// Vercel Serverless Function: High-Fidelity Korean AI TTS Audio Streamer (ESM)
// 1순위: Gemini Neural TTS (Kore 여성 / Charon 남성 -> WAV)
// 2순위: Microsoft Edge Neural TTS (무료·무제한 고음질 신경망 음성: ko-KR-SunHiNeural 여성 / ko-KR-InJoonNeural 남성 -> MP3)
// 3순위: Google Translate TTS (최후 무중단 안전망)
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts'

/**
 * Gemini가 반환하는 Raw PCM (24kHz, 16-bit, Mono, Little-Endian)에
 * 표준 44바이트 WAV 헤더를 붙여 모든 모바일·PC 브라우저에서 100% 재생 가능하게 변환
 */
function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8
  const blockAlign = (channels * bitsPerSample) / 8
  const dataSize = pcmBuffer.length
  const header = Buffer.alloc(44)

  header.write('RIFF', 0)
  header.writeUInt32LE(36 + dataSize, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16) // PCM fmt chunk size
  header.writeUInt16LE(1, 20) // AudioFormat = 1 (PCM)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36)
  header.writeUInt32LE(dataSize, 40)

  return Buffer.concat([header, pcmBuffer])
}

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Orus', 'Aoede', 'Puck', 'Fenrir', 'Leda', 'Zephyr'])

async function synthesizeWithGeminiTts(cleanText, apiKey, requestedVoice = '', debugErrors = null) {
  const candidateModels = process.env.GEMINI_TTS_MODEL
    ? [process.env.GEMINI_TTS_MODEL]
    : ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts']

  const voiceName = ALLOWED_VOICES.has(requestedVoice)
    ? requestedVoice
    : (process.env.GEMINI_TTS_VOICE || 'Kore')

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 14000)

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: cleanText }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        }),
      })

      clearTimeout(timeout)

      if (!res.ok) {
        const errSnippet = await res.text().catch(() => '')
        console.error(`[tts] Gemini TTS error (${model}):`, res.status, errSnippet.slice(0, 180))
        if (debugErrors) debugErrors.push({ model, status: res.status, err: errSnippet.slice(0, 120) })
        continue
      }

      const data = await res.json()
      const parts = data?.candidates?.[0]?.content?.parts || []
      const audioPart = parts.find((p) => p?.inlineData?.data || p?.inline_data?.data)
      const inline = audioPart?.inlineData || audioPart?.inline_data

      if (!inline?.data) {
        continue
      }

      const rawBuf = Buffer.from(inline.data, 'base64')
      const mime = String(inline.mimeType || inline.mime_type || 'audio/pcm').toLowerCase()

      if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3') || mime.includes('ogg')) {
        return { buffer: rawBuf, contentType: mime.split(';')[0], model }
      }

      // 기본 L16 / audio/pcm -> 24kHz WAV 래핑
      const rateMatch = mime.match(/rate=(\d+)/)
      const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000
      const wavBuf = wrapPcmAsWav(rawBuf, sampleRate, 1, 16)
      return { buffer: wavBuf, contentType: 'audio/wav', model }
    } catch (err) {
      console.error(`[tts] Gemini TTS exception (${model}):`, err?.message || err)
    }
  }

  return null
}

async function synthesizeWithEdgeNeuralTts(cleanText, requestedVoice = '') {
  const isMaleVoice = requestedVoice === 'Charon' || requestedVoice === 'Orus' || requestedVoice === 'Fenrir'
  const edgeVoice = isMaleVoice ? 'ko-KR-InJoonNeural' : 'ko-KR-SunHiNeural'
  const streamOpts = isMaleVoice
    ? { rate: '-8%', pitch: '-4Hz', volume: '+5%' }
    : { rate: '-4%', pitch: '+0Hz', volume: '+5%' }

  const tts = new MsEdgeTTS()
  await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3)
  const { audioStream } = tts.toStream(cleanText, streamOpts)

  return new Promise((resolve, reject) => {
    const chunks = []
    const timer = setTimeout(() => {
      try {
        tts.close()
      } catch {}
      reject(new Error('Edge TTS timeout'))
    }, 7000)

    audioStream.on('data', (chunk) => chunks.push(Buffer.from(chunk)))
    audioStream.on('end', () => {
      clearTimeout(timer)
      const buffer = Buffer.concat(chunks)
      try {
        tts.close()
      } catch {}
      if (buffer.length > 100) {
        resolve({ buffer, edgeVoice })
      } else {
        reject(new Error('Empty Edge TTS audio buffer'))
      }
    })
    audioStream.on('error', (err) => {
      clearTimeout(timer)
      try {
        tts.close()
      } catch {}
      reject(err)
    })
  })
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  const rawText = req.query.text || ''
  if (!rawText || !String(rawText).trim()) {
    return res.status(400).json({ error: 'Text is required' })
  }

  // 괄호 안 한자 및 불필요한 기호 정제
  const cleanText = String(rawText)
    .replace(/\([一-龥\s·,]+\)/g, '')
    .replace(/[《》“”"']/g, ' ')
    .replace(/[①②③④⑤]/g, '')
    .replace(/·/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400)

  // 1순위: Gemini Neural 한국어 AI 음성 (기본: Kore 여성 / ?voice=Charon 등 선택 가능)
  const requestedVoice = String(req.query.voice || '').trim()
  const isDebug = req.query.debug === '1'
  const debugErrors = isDebug ? [] : null
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || ''
  if (apiKey) {
    const aiAudio = await synthesizeWithGeminiTts(cleanText, apiKey, requestedVoice, debugErrors)
    if (aiAudio && aiAudio.buffer && aiAudio.buffer.length > 100) {
      if (isDebug) {
        return res.status(200).json({ ok: true, model: aiAudio.model, voice: requestedVoice || process.env.GEMINI_TTS_VOICE || 'Kore', contentType: aiAudio.contentType, tried: debugErrors })
      }
      res.setHeader('Content-Type', aiAudio.contentType)
      res.setHeader('X-TTS-Engine', `gemini:${aiAudio.model}`)
      // Edge CDN 캐싱 7일 (동일 법문·FAQ는 0.01초 만에 즉각 스트리밍 + API 호출 절감)
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400')
      res.setHeader('Content-Length', aiAudio.buffer.length)
      return res.status(200).send(aiAudio.buffer)
    }
  }

  // 2순위: 무료·무제한 Microsoft Edge Neural TTS (ko-KR-SunHiNeural 여성 / ko-KR-InJoonNeural 남성)
  try {
    const edgeAudio = await synthesizeWithEdgeNeuralTts(cleanText, requestedVoice)
    if (edgeAudio && edgeAudio.buffer && edgeAudio.buffer.length > 100) {
      if (isDebug) {
        return res.status(200).json({ ok: true, engine: `edge-neural:${edgeAudio.edgeVoice}`, tried: debugErrors })
      }
      res.setHeader('Content-Type', 'audio/mpeg')
      res.setHeader('X-TTS-Engine', `edge-neural:${edgeAudio.edgeVoice}`)
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400')
      res.setHeader('Content-Length', edgeAudio.buffer.length)
      return res.status(200).send(edgeAudio.buffer)
    }
  } catch (edgeErr) {
    console.warn('[tts] Edge Neural TTS fallback:', edgeErr?.message || edgeErr)
    if (debugErrors) debugErrors.push({ model: 'edge-neural', status: 'error', err: String(edgeErr?.message || edgeErr).slice(0, 120) })
  }

  if (isDebug) {
    return res.status(200).json({ ok: false, fallback: 'google-translate', tried: debugErrors })
  }

  // 3순위: 무중단 폴백 (Google Translate TTS)
  const fallbackText = cleanText.slice(0, 200)
  const targetUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ko&client=tw-ob&q=${encodeURIComponent(fallbackText)}`

  try {
    const upstreamRes = await fetch(targetUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
        Accept: '*/*',
      },
    })

    if (!upstreamRes.ok) {
      return res.status(upstreamRes.status).json({ error: 'TTS upstream error' })
    }

    const arrayBuffer = await upstreamRes.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('X-TTS-Engine', 'google-translate-fallback')
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400')
    res.setHeader('Content-Length', buffer.length)

    return res.status(200).send(buffer)
  } catch (err) {
    console.error('TTS Fetch Error:', err)
    return res.status(500).json({ error: err.message || 'Internal Server Error' })
  }
}
