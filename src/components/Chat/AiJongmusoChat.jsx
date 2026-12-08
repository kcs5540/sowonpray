import React, { useState, useRef, useEffect } from 'react'
import {
  X,
  Send,
  Sparkles,
  RotateCcw,
  Phone,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageCircleHeart,
  Volume2,
  VolumeX,
  Square,
  Mic,
  MicOff,
} from 'lucide-react'
import {
  JONGMUSO_QUICK_QUESTIONS,
  JONGMUSO_SCENARIOS,
  matchLocalJongmusoResponse,
  normalizeJongmusoVoiceText,
} from '../../lib/jongmusoKnowledge'

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'

function formatBelieverLabel(currentUser) {
  if (!currentUser?.name) return ''
  return currentUser.dharma_name
    ? `${currentUser.name}(${currentUser.dharma_name}) 불자님`
    : `${currentUser.name} 불자님`
}

function buildWelcomeMessage(currentUser) {
  const believerLabel = formatBelieverLabel(currentUser)
  const greeting = believerLabel ? `${believerLabel}, 합장 인사드립니다 🙏` : '합장 인사드립니다 🙏'
  return {
    id: 'welcome',
    role: 'assistant',
    source: 'official',
    text:
      `${greeting}\n` +
      '**제주 소원사 24시 AI 종무소**입니다.\n\n' +
      '소원등 켜기, 사시예불, 생전예수재·영구위패, 천도재·반려동물 천도재, 오시는 길 등 궁금하신 내용을 아래 버튼으로 누르시거나 편하게 질문해 주세요.',
    actions: [],
  }
}

/**
 * 마크다운 라이브러리 없이 **굵게**, [텍스트](https://...), 일반 https://... 링크를 안전하게 클릭 가능하도록 렌더링
 */
function renderFormattedText(text = '') {
  const lines = String(text).split('\n')
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)]+)/g

  return lines.map((line, lineIdx) => {
    const parts = line.split(tokenRegex)
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (!part) return null
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIdx} className="font-bold text-[#1B1815]">
                {part.slice(2, -2)}
              </strong>
            )
          }
          const mdLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
          if (mdLink) {
            return (
              <a
                key={partIdx}
                href={mdLink[2]}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8A6510] underline decoration-[#C59B27]/70 underline-offset-2 font-semibold hover:text-[#B8860B] break-all"
              >
                {mdLink[1]}
              </a>
            )
          }
          if (/^https?:\/\//.test(part)) {
            const cleanUrl = part.replace(/[.,!?]+$/, '')
            const trailing = part.slice(cleanUrl.length)
            return (
              <React.Fragment key={partIdx}>
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8A6510] underline decoration-[#C59B27]/70 underline-offset-2 font-semibold hover:text-[#B8860B] break-all"
                >
                  {cleanUrl}
                </a>
                {trailing}
              </React.Fragment>
            )
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    )
  })
}

/**
 * 음성 읽기(TTS)를 위해 URL·이모지·마크다운 기호를 정제하고 200자 단위 문장으로 분할
 */
function splitTextForTts(rawText = '') {
  const cleaned = String(rawText)
    .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, '$1')
    .replace(/https?:\/\/[^\s)]+/g, '')
    .replace(/\*\*/g, '')
    .replace(/[•·]/g, ', ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return []

  const sentences = cleaned.split(/(?<=[.!?다요죠])\s+/)
  const chunks = []
  let current = ''

  for (const s of sentences) {
    if (!s) continue
    // 첫 번째 청크는 85자 이하로 짧게 끊어 1초대 초고속 첫 음성 시작 유도, 이후 청크는 260자로 자연스럽게 연결
    const maxLen = chunks.length === 0 ? 85 : 260
    if (!current) {
      current = s.slice(0, maxLen)
    } else if ((current + ' ' + s).trim().length <= maxLen) {
      current = (current + ' ' + s).trim()
    } else {
      chunks.push(current)
      current = s.slice(0, 260)
    }
  }
  if (current) chunks.push(current)
  return chunks.slice(0, 6)
}

export default function AiJongmusoChat({
  activeTab,
  onNavigateTab,
  currentUser,
  onPrefillBulsaCounsel,
  onOpenVisitForm,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(() => [buildWelcomeMessage(currentUser)])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [speakingMsgId, setSpeakingMsgId] = useState(null)
  const [ttsLoadingMsgId, setTtsLoadingMsgId] = useState(null)
  const [isListening, setIsListening] = useState(false)
  const [isAutoVoiceReply, setIsAutoVoiceReply] = useState(true)
  const [voiceNotice, setVoiceNotice] = useState('')
  const scrollEndRef = useRef(null)
  const inputRef = useRef(null)
  const chipBarRef = useRef(null)
  const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false })
  const audioRef = useRef(null)
  const ttsCancelRef = useRef(false)
  const recognitionRef = useRef(null)
  const wantListeningRef = useRef(false)
  const usedVoiceRef = useRef(false)
  const hasSpokenInSessionRef = useRef(false)
  const promptedSilenceRef = useRef(false)
  const voiceAutoStopTimerRef = useRef(null)
  const voiceSilencePromptTimerRef = useRef(null)
  const voiceAutoSubmitTimerRef = useRef(null)
  const voiceUnlockedPlayerRef = useRef(null)
  const promptAudioUrlRef = useRef(null)
  const handleSendRef = useRef(null)
  const finalTranscriptRef = useRef('')

  const unlockAudioPlayer = () => {
    try {
      const player = new Audio(SILENT_WAV_DATA_URI)
      player.setAttribute('playsinline', 'true')
      const unlockPromise = player.play()
      if (unlockPromise && typeof unlockPromise.catch === 'function') {
        unlockPromise.catch(() => {})
      }
      return player
    } catch {
      return null
    }
  }

  const stopSpeaking = () => {
    ttsCancelRef.current = true
    if (audioRef.current) {
      try {
        audioRef.current.pause()
        audioRef.current.src = ''
      } catch {}
      audioRef.current = null
    }
    setSpeakingMsgId(null)
    setTtsLoadingMsgId(null)
  }

  const handleToggleSpeak = async (msg, preUnlockedPlayer = null) => {
    if (!msg || !msg.text) return
    if (speakingMsgId === msg.id || ttsLoadingMsgId === msg.id) {
      stopSpeaking()
      return
    }

    stopSpeaking()
    const chunks = splitTextForTts(msg.text)
    if (chunks.length === 0) return

    ttsCancelRef.current = false
    setTtsLoadingMsgId(msg.id)
    setSpeakingMsgId(msg.id)

    // iOS Safari 자동재생 정책 대응: 사전 잠금 해제된 플레이어가 있으면 재사용, 없으면 동기 컨텍스트에서 잠금 해제
    let player = preUnlockedPlayer
    if (player) {
      audioRef.current = player
    } else {
      player = unlockAudioPlayer()
      if (player) audioRef.current = player
    }

    const fetchChunkBlobUrl = async (textChunk) => {
      try {
        const res = await fetch(`/api/tts?voice=Kore&v=4&text=${encodeURIComponent(textChunk)}`)
        if (!res.ok) return null
        const blob = await res.blob()
        return URL.createObjectURL(blob)
      } catch {
        return null
      }
    }

    // 첫 청크 즉시 생성 시작 + 두 번째 청크부터는 재생 중 백그라운드 프리페치
    let nextPromise = fetchChunkBlobUrl(chunks[0])

    for (let i = 0; i < chunks.length; i++) {
      if (ttsCancelRef.current) break
      const blobUrl = await nextPromise
      if (ttsCancelRef.current) {
        if (blobUrl) URL.revokeObjectURL(blobUrl)
        break
      }

      // 다음 청크가 있으면 현재 청크 재생과 동시에 미리 백그라운드 생성
      if (i + 1 < chunks.length) {
        nextPromise = fetchChunkBlobUrl(chunks[i + 1])
      }

      if (!blobUrl) continue
      if (i === 0) setTtsLoadingMsgId(null)

      await new Promise((resolve) => {
        try {
          const audio = player || new Audio()
          audioRef.current = audio
          audio.onended = () => {
            URL.revokeObjectURL(blobUrl)
            resolve()
          }
          audio.onerror = () => {
            URL.revokeObjectURL(blobUrl)
            resolve()
          }
          audio.src = blobUrl
          const playPromise = audio.play()
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              URL.revokeObjectURL(blobUrl)
              resolve()
            })
          }
        } catch {
          URL.revokeObjectURL(blobUrl)
          resolve()
        }
      })
    }

    if (!ttsCancelRef.current) {
      setSpeakingMsgId(null)
      setTtsLoadingMsgId(null)
      audioRef.current = null
    }
  }

  const dedupeSpeechRepeat = (raw) => {
    const cleaned = String(raw || '').replace(/\s+/g, ' ').trim()
    if (!cleaned) return ''
    const words = cleaned.split(' ')
    const out = []
    for (let i = 0; i < words.length; i++) {
      const w = words[i]
      if (!w) continue
      // 1어절 연속 중복 제거 (예: "소원등 소원등" -> "소원등")
      if (out.length > 0 && out[out.length - 1] === w) continue
      out.push(w)
    }
    // 2~5어절 구절 연속 반복 제거 (예: "오늘 마음이 오늘 마음이" -> "오늘 마음이")
    let arr = out
    for (let size = 5; size >= 2; size--) {
      let changed = true
      while (changed) {
        changed = false
        for (let i = 0; i + size * 2 <= arr.length; i++) {
          const left = arr.slice(i, i + size).join(' ')
          const right = arr.slice(i + size, i + size * 2).join(' ')
          if (left === right) {
            arr = [...arr.slice(0, i + size), ...arr.slice(i + size * 2)]
            changed = true
            break
          }
        }
      }
    }
    return arr.join(' ')
  }

  const clearVoiceTimers = () => {
    if (voiceAutoStopTimerRef.current) {
      clearTimeout(voiceAutoStopTimerRef.current)
      voiceAutoStopTimerRef.current = null
    }
    if (voiceSilencePromptTimerRef.current) {
      clearTimeout(voiceSilencePromptTimerRef.current)
      voiceSilencePromptTimerRef.current = null
    }
    if (voiceAutoSubmitTimerRef.current) {
      clearTimeout(voiceAutoSubmitTimerRef.current)
      voiceAutoSubmitTimerRef.current = null
    }
  }

  const pauseRecognitionOnly = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null
        recognitionRef.current.stop()
      } catch {}
      recognitionRef.current = null
    }
  }

  const stopListening = () => {
    wantListeningRef.current = false
    clearVoiceTimers()
    pauseRecognitionOnly()
    setIsListening(false)
  }

  const playSilencePromptAndResume = async (onDoneResume) => {
    const promptText = '네, 듣고 있습니다. 궁금한 점을 편하게 말씀해 주세요.'
    setVoiceNotice('🎙️ 편하게 말씀해 주세요...')

    // 하울링 방지: 안내 음성이 나가는 동안 잠시 마이크 중단
    pauseRecognitionOnly()

    try {
      let blobUrl = promptAudioUrlRef.current
      if (!blobUrl) {
        const res = await fetch(`/api/tts?voice=Kore&v=4&text=${encodeURIComponent(promptText)}`)
        if (res.ok) {
          const blob = await res.blob()
          blobUrl = URL.createObjectURL(blob)
          promptAudioUrlRef.current = blobUrl
        }
      }

      if (blobUrl && wantListeningRef.current) {
        await new Promise((resolve) => {
          try {
            const audio = voiceUnlockedPlayerRef.current || new Audio()
            audioRef.current = audio
            audio.onended = () => resolve()
            audio.onerror = () => resolve()
            audio.src = blobUrl
            const p = audio.play()
            if (p && typeof p.catch === 'function') {
              p.catch(() => resolve())
            }
          } catch {
            resolve()
          }
        })
        audioRef.current = null
      }
    } catch {
      // TTS 실패 시에도 마이크 재개
    }

    if (wantListeningRef.current && typeof onDoneResume === 'function') {
      onDoneResume()
    }
  }

  const handleToggleVoiceInput = () => {
    if (isListening || wantListeningRef.current) {
      stopListening()
      setVoiceNotice('')
      return
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)

    if (!SpeechRecognition) {
      setVoiceNotice('현재 브라우저에서는 음성 입력이 지원되지 않습니다. 크롬·삼성인터넷에서 이용해 주세요.')
      setTimeout(() => setVoiceNotice(''), 3500)
      return
    }

    stopSpeaking()
    clearVoiceTimers()
    // 마이크 버튼 클릭 동기 컨텍스트에서 오디오 잠금 해제 (무음 안내 + 자동 답변 재사용)
    voiceUnlockedPlayerRef.current = unlockAudioPlayer()

    setVoiceNotice('🎙️ 듣고 있습니다. 말씀이 끝나면 자동으로 답변해 드립니다.')
    wantListeningRef.current = true
    usedVoiceRef.current = true
    hasSpokenInSessionRef.current = false
    promptedSilenceRef.current = false
    finalTranscriptRef.current = input.trim()

    const startRecognitionSession = () => {
      if (!wantListeningRef.current) return
      try {
        const recognition = new SpeechRecognition()
        recognition.lang = 'ko-KR'
        recognition.interimResults = true
        recognition.continuous = true
        recognitionRef.current = recognition
        let sessionFinalText = ''

        recognition.onstart = () => {
          setIsListening(true)
          clearVoiceTimers()

          if (!hasSpokenInSessionRef.current && !promptedSilenceRef.current) {
            // 4초간 말씀이 없으면 마이크 잠시 멈추고 음성으로 질문 요청 안내 1회
            voiceSilencePromptTimerRef.current = setTimeout(() => {
              if (!wantListeningRef.current || hasSpokenInSessionRef.current) return
              promptedSilenceRef.current = true
              playSilencePromptAndResume(() => {
                startRecognitionSession()
              })
            }, 4000)
          } else {
            // 안내 이후 또는 재개 후 6초간 말씀이 없으면 조용히 종료
            voiceAutoStopTimerRef.current = setTimeout(() => {
              stopListening()
              setVoiceNotice('')
            }, 6000)
          }
        }

        recognition.onresult = (event) => {
          const startIdx = typeof event.resultIndex === 'number' ? event.resultIndex : 0
          let interimPart = ''
          for (let i = startIdx; i < event.results.length; i++) {
            const text = (event.results[i][0]?.transcript || '').replace(/\s+/g, ' ').trim()
            if (!text) continue
            if (event.results[i].isFinal) {
              if (!sessionFinalText.endsWith(text)) {
                sessionFinalText = [sessionFinalText, text].filter(Boolean).join(' ').trim()
              }
            } else {
              interimPart = text
            }
          }
          const base = finalTranscriptRef.current
          const mergedInterim =
            interimPart && !sessionFinalText.endsWith(interimPart) && !base.endsWith(interimPart)
              ? interimPart
              : ''
          const rawCombined = [base, sessionFinalText, mergedInterim].filter(Boolean).join(' ').trim()
          const combined = normalizeJongmusoVoiceText(dedupeSpeechRepeat(rawCombined))

          if (combined) {
            hasSpokenInSessionRef.current = true
            usedVoiceRef.current = true
            setInput(combined)

            // 무음 안내 타이머 해제
            if (voiceSilencePromptTimerRef.current) {
              clearTimeout(voiceSilencePromptTimerRef.current)
              voiceSilencePromptTimerRef.current = null
            }
            if (voiceAutoStopTimerRef.current) {
              clearTimeout(voiceAutoStopTimerRef.current)
              voiceAutoStopTimerRef.current = null
            }

            // 최소 2글자 이상 유효 질문이면 마지막 발화 후 2.8초 침묵 시 자동 전송
            if (combined.length >= 2) {
              setVoiceNotice('⏳ 말씀이 끝나면 잠시 후 자동으로 질문을 보냅니다...')
              if (voiceAutoSubmitTimerRef.current) clearTimeout(voiceAutoSubmitTimerRef.current)
              voiceAutoSubmitTimerRef.current = setTimeout(() => {
                if (!wantListeningRef.current) return
                if (typeof handleSendRef.current === 'function') {
                  handleSendRef.current(null, combined)
                }
              }, 2800)
            }
          }
        }

        recognition.onerror = (event) => {
          const errCode = event?.error || ''
          if (errCode === 'no-speech' && wantListeningRef.current) {
            // 잠깐 말이 없어도 바로 끄지 않고 계속 듣기 유지
            return
          }
          stopListening()
          if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
            setVoiceNotice('브라우저 주소창 왼쪽 자물쇠(권한)에서 마이크를 허용해 주세요.')
          } else {
            setVoiceNotice('음성 인식이 잠시 중단되었습니다. 마이크 버튼을 다시 눌러주세요.')
          }
          setTimeout(() => setVoiceNotice(''), 4000)
        }

        recognition.onend = () => {
          recognitionRef.current = null
          // 브라우저가 일찍 끊더라도 사용자가 끄기 전이면 매끄럽게 이어서 듣기
          if (wantListeningRef.current) {
            finalTranscriptRef.current = dedupeSpeechRepeat(
              inputRef.current?.value?.trim() || finalTranscriptRef.current
            )
            setTimeout(() => {
              if (wantListeningRef.current) startRecognitionSession()
            }, 150)
          } else {
            setIsListening(false)
          }
        }

        recognition.start()
      } catch {
        stopListening()
      }
    }

    startRecognitionSession()
  }

  useEffect(() => {
    if (!isOpen) {
      stopSpeaking()
      stopListening()
    }
  }, [isOpen])

  useEffect(() => {
    return () => {
      stopSpeaking()
      stopListening()
    }
  }, [])

  const handleChipBarWheel = (e) => {
    const el = chipBarRef.current
    if (!el || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    el.scrollLeft += e.deltaY
  }

  const handleChipBarMouseDown = (e) => {
    const el = chipBarRef.current
    if (!el) return
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    }
  }

  const handleChipBarMouseMove = (e) => {
    const el = chipBarRef.current
    if (!el || !dragStateRef.current.isDown) return
    const x = e.pageX - el.offsetLeft
    const walk = x - dragStateRef.current.startX
    if (Math.abs(walk) > 4) {
      dragStateRef.current.moved = true
    }
    el.scrollLeft = dragStateRef.current.scrollLeft - walk
  }

  const handleChipBarMouseUpOrLeave = () => {
    dragStateRef.current.isDown = false
  }

  const scrollChipBarBy = (delta) => {
    const el = chipBarRef.current
    if (!el) return
    el.scrollBy({ left: delta, behavior: 'smooth' })
  }

  // 관리자/포교위원장/명함 전용 화면에서는 플로팅 버튼 숨김 (업무 화면 방해 방지)
  const isHiddenTab =
    activeTab === 'admin' || activeTab === 'agent' || activeTab === 'card' || activeTab === 'sanctuary'

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id === 'welcome') {
        return [buildWelcomeMessage(currentUser)]
      }
      return prev
    })
  }, [currentUser?.name, currentUser?.dharma_name])

  useEffect(() => {
    if (isOpen && scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isLoading, isOpen])

  if (isHiddenTab) {
    return null
  }

  const handleReset = () => {
    setMessages([buildWelcomeMessage(currentUser)])
    setInput('')
    setIsLoading(false)
  }

  const handleActionClick = (action) => {
    if (!action) return
    if (action.type === 'visit' && typeof onOpenVisitForm === 'function') {
      setIsOpen(false)
      onOpenVisitForm()
      return
    }
    if (action.type === 'tab' && typeof onNavigateTab === 'function') {
      if (action.target === 'bulsa' && typeof onPrefillBulsaCounsel === 'function') {
        const userQueries = messages
          .filter((m) => m.role === 'user')
          .map((m) => String(m.text || '').trim())
          .filter(Boolean)
        if (userQueries.length > 0) {
          onPrefillBulsaCounsel(userQueries.slice(-3).join(' / '))
        }
      }
      setIsOpen(false)
      onNavigateTab(action.target)
      setTimeout(() => {
        try {
          if (action.target === 'bulsa') {
            const formEl = document.getElementById('bulsa-application-form')
            if (formEl) {
              formEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
              return
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' })
        } catch {}
      }, 180)
    }
  }

  // 원클릭 자주 묻는 질문: 0원 · 0.01초 즉시 정확한 공식 안내
  const handleQuickQuestion = (item) => {
    if (isLoading) return
    const scenario = JONGMUSO_SCENARIOS[item.id]
    if (!scenario) return

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: item.prompt,
    }
    const botMsg = {
      id: `b_${Date.now() + 1}`,
      role: 'assistant',
      source: 'official',
      text: scenario.reply,
      actions: scenario.actions || [],
    }
    setMessages((prev) => [...prev, userMsg, botMsg])
  }

  // 자유 입력 질문: 1차 Gemini AI(/api/ai-jongmuso) -> 미설정/오류 시 2차 로컬 스마트 엔진 무중단 폴백
  const handleSend = async (e, overrideText = null) => {
    if (e) e.preventDefault()
    const shouldAutoSpeak = isAutoVoiceReply && (usedVoiceRef.current || overrideText !== null)
    usedVoiceRef.current = false
    stopListening()
    setVoiceNotice('')
    const trimmed = normalizeJongmusoVoiceText((overrideText !== null ? overrideText : input).trim())
    if (!trimmed || isLoading) return

    // 모바일 브라우저 자동재생 정책 대응: 수동 전송 시 새 오디오 잠금 해제, 자동 전송 시 마이크 클릭 때 잠금 해제한 플레이어 재사용
    const preUnlockedPlayer = shouldAutoSpeak
      ? (e ? unlockAudioPlayer() : (voiceUnlockedPlayerRef.current || unlockAudioPlayer()))
      : null
    voiceUnlockedPlayerRef.current = null

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    }

    const recentHistory = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text }))

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    try {
      const res = await fetch('/api/ai-jongmuso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: recentHistory,
          userName: formatBelieverLabel(currentUser),
        }),
      })

      if (res.ok) {
        const data = await res.json()
        if (data && data.mode === 'ai' && data.reply) {
          const botMsg = {
            id: `b_${Date.now()}`,
            role: 'assistant',
            source: 'ai',
            text: data.reply,
            actions: Array.isArray(data.actions) ? data.actions : [],
          }
          setMessages((prev) => [...prev, botMsg])
          setIsLoading(false)
          if (shouldAutoSpeak) {
            handleToggleSpeak(botMsg, preUnlockedPlayer)
          }
          return
        }
      }
    } catch {
      // 네트워크 오류 또는 로컬 개발환경 API 미실행 시 조용히 로컬 엔진으로 폴백
    }

    // 무중단 로컬 스마트 키워드 응답
    const fallback = matchLocalJongmusoResponse(trimmed)
    const fallbackMsg = {
      id: `b_${Date.now()}`,
      role: 'assistant',
      source: 'official',
      text: fallback.reply,
      actions: fallback.actions || [],
    }
    setMessages((prev) => [...prev, fallbackMsg])
    setIsLoading(false)
    if (shouldAutoSpeak) {
      handleToggleSpeak(fallbackMsg, preUnlockedPlayer)
    }
  }

  handleSendRef.current = handleSend

  return (
    <>
      {/* 1. 플로팅 진입 버튼 (하단 네비게이션 바로 위 우측, 480px 컨테이너 정렬) */}
      {!isOpen && (
        <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 pointer-events-none px-3 flex justify-end">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="24시 AI 종무소 안내 열기"
            className="pointer-events-auto group flex items-center gap-2 pl-3 pr-3.5 py-2.5 rounded-full bg-gradient-to-r from-[#241E18] via-[#1B1612] to-[#2B2216] text-[#FAF8F5] border border-[#C59B27]/75 shadow-[0_6px_22px_rgba(0,0,0,0.55),0_0_14px_rgba(197,155,39,0.28)] hover:border-[#F5D061] active:scale-95 transition-all cursor-pointer"
          >
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#F5D061] to-[#B88918] text-[#1B1612] shadow-inner">
              <MessageCircleHeart className="w-3.5 h-3.5 stroke-[2.3px]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border border-[#1B1612]" />
              </span>
            </span>
            <div className="flex flex-col items-start leading-none">
              <span className="text-[10px] font-semibold text-[#F5D061] tracking-tight">
                24시 실시간
              </span>
              <span className="text-[12.5px] font-extrabold text-white tracking-tight mt-0.5">
                AI 종무소
              </span>
            </div>
          </button>
        </div>
      )}

      {/* 2. 24시 AI 종무소 대화 모달 (바텀 시트) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false)
          }}
        >
          <div className="w-full max-w-[480px] h-[86vh] max-h-[700px] bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl border border-[#C59B27]/50 shadow-2xl flex flex-col overflow-hidden">
            {/* 헤더 */}
            <header className="shrink-0 bg-gradient-to-r from-[#1E1915] via-[#262019] to-[#1B1713] text-[#FAF8F5] px-4 py-3.5 border-b border-[#C59B27]/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F5D061] to-[#B88918] text-[#1B1612] flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-4.5 h-4.5 stroke-[2.2px]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-serif-kr text-[14.5px] font-bold text-[#FAF8F5] whitespace-nowrap">
                      제주 소원사 AI 종무소
                    </h2>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-300 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      24시 응대중
                    </span>
                  </div>
                  <p className="text-[11px] text-[#CFC6B8] truncate mt-0.5">
                    소원등 · 사시예불 · 불사상담 · 오시는 길 안내
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !isAutoVoiceReply
                    setIsAutoVoiceReply(next)
                    if (!next) stopSpeaking()
                    setVoiceNotice(
                      next
                        ? '🔊 음성 질문 시 답변 자동 듣기가 켜졌습니다.'
                        : '🔇 음성 질문 시 자동 듣기가 꺼졌습니다. 필요 시 말풍선 [듣기]를 눌러주세요.'
                    )
                    setTimeout(() => setVoiceNotice(''), 3000)
                  }}
                  title={isAutoVoiceReply ? '음성 질문 시 자동 음성 답변 켜짐' : '자동 음성 답변 꺼짐'}
                  aria-label={isAutoVoiceReply ? '자동 음성 답변 끄기' : '자동 음성 답변 켜기'}
                  className={`p-2 rounded-full transition cursor-pointer ${
                    isAutoVoiceReply
                      ? 'text-[#F5D061] bg-white/10 hover:bg-white/20'
                      : 'text-[#9CA3AF] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {isAutoVoiceReply ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="대화 초기화"
                  className="p-2 rounded-full text-[#CFC6B8] hover:text-[#F5D061] hover:bg-white/10 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="닫기"
                  className="p-2 rounded-full text-[#CFC6B8] hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* 메시지 영역 */}
            <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 bg-[#F6F2EB]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user'
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    {!isUser && (
                      <div className="flex items-center gap-1.5 mb-1 pl-1">
                        <span className="text-[11px] font-bold text-[#7A5B14]">
                          🪷 AI 종무소 안내원
                        </span>
                        {msg.source === 'ai' && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-[#C59B27]/15 text-[#8A6510] border border-[#C59B27]/30">
                            AI 실시간 답변
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleSpeak(msg)}
                          aria-label={speakingMsgId === msg.id ? '음성 읽기 멈춤' : '음성으로 듣기'}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border transition cursor-pointer ${
                            speakingMsgId === msg.id
                              ? 'bg-[#C59B27] text-white border-[#A67C18] animate-pulse'
                              : 'bg-white text-[#6E5620] border-[#DDD4C4] hover:border-[#C59B27]'
                          }`}
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <Square className="w-2.5 h-2.5 fill-current" />
                              <span>{ttsLoadingMsgId === msg.id ? '준비중...' : '멈춤'}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>듣기</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-3 text-[14px] leading-[1.6] shadow-xs ${
                        isUser
                          ? 'bg-[#231D17] text-[#FAF8F5] rounded-tr-sm border border-[#C59B27]/30'
                          : 'bg-white text-[#2A2622] rounded-tl-sm border border-[#E5DEC9]'
                      }`}
                    >
                      {isUser ? msg.text : renderFormattedText(msg.text)}
                    </div>

                    {/* 바로가기 CTA 버튼 */}
                    {!isUser && Array.isArray(msg.actions) && msg.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2 max-w-[92%]">
                        {msg.actions.map((act, idx) => {
                          if (act.type === 'call') {
                            return (
                              <a
                                key={idx}
                                href={`tel:${act.target.replace(/[^0-9]/g, '')}`}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#231D17] hover:bg-[#332A21] text-[#F5D061] text-[12.5px] font-bold border border-[#C59B27]/50 shadow-xs transition"
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span>{act.label.replace(/^📞\s*/, '')}</span>
                              </a>
                            )
                          }
                          if (act.type === 'link') {
                            return (
                              <a
                                key={idx}
                                href={act.target}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-[#FAF5E8] text-[#7A5B14] text-[12.5px] font-bold border border-[#C59B27]/60 shadow-xs transition"
                              >
                                <span>{act.label}</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              </a>
                            )
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleActionClick(act)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-[#C59B27] to-[#A67C18] hover:brightness-105 text-white text-[12.5px] font-bold shadow-xs transition cursor-pointer"
                            >
                              <span>{act.label}</span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* 초기 화면 원클릭 자주 묻는 질문 6종 그리드 */}
              {messages.length === 1 && (
                <div className="pt-1">
                  <div className="text-[11.5px] font-bold text-[#7D7265] mb-2 pl-1">
                    자주 묻는 안내 (눌러서 바로 확인)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {JONGMUSO_QUICK_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleQuickQuestion(item)}
                        className="text-left px-3 py-2.5 rounded-xl bg-white hover:bg-[#FDF8EC] border border-[#DDD4C4] hover:border-[#C59B27] text-[12.5px] font-bold text-[#2A2622] shadow-2xs active:scale-[0.98] transition cursor-pointer leading-snug"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* AI 응답 로딩 표시 */}
              {isLoading && (
                <div className="flex items-start gap-2">
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-[#E5DEC9] text-[13px] text-[#7A5B14] font-semibold flex items-center gap-2 shadow-2xs">
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27] animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27] animate-bounce [animation-delay:240ms]" />
                    </span>
                    <span>정성껏 답변을 준비하고 있습니다...</span>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* 대화 진행 중 빠른 질문 칩 가로 스크롤 바 (모바일 스와이프 + PC 화살표·휠·드래그 모두 지원) */}
            {messages.length > 1 && (
              <div className="shrink-0 bg-[#EFE9DD] border-t border-[#E0D6C4] px-1.5 py-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollChipBarBy(-180)}
                  aria-label="이전 질문 보기"
                  className="shrink-0 w-6 h-6 rounded-full bg-white/90 hover:bg-[#FDF8EC] border border-[#D8CCB7] text-[#6B5B45] flex items-center justify-center shadow-2xs transition cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div
                  ref={chipBarRef}
                  onWheel={handleChipBarWheel}
                  onMouseDown={handleChipBarMouseDown}
                  onMouseMove={handleChipBarMouseMove}
                  onMouseUp={handleChipBarMouseUpOrLeave}
                  onMouseLeave={handleChipBarMouseUpOrLeave}
                  className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar select-none cursor-grab active:cursor-grabbing"
                >
                  {JONGMUSO_QUICK_QUESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        if (dragStateRef.current.moved) {
                          dragStateRef.current.moved = false
                          return
                        }
                        handleQuickQuestion(item)
                      }}
                      className="shrink-0 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#FDF8EC] border border-[#D8CCB7] text-[11.5px] font-bold text-[#3D352C] whitespace-nowrap transition cursor-pointer disabled:opacity-50"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => scrollChipBarBy(180)}
                  aria-label="다음 질문 보기"
                  className="shrink-0 w-6 h-6 rounded-full bg-white/90 hover:bg-[#FDF8EC] border border-[#D8CCB7] text-[#6B5B45] flex items-center justify-center shadow-2xs transition cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 음성 안내 메시지 */}
            {voiceNotice && (
              <div className="shrink-0 bg-[#FFF8E6] border-t border-[#E6D39C] px-3.5 py-1.5 text-[11.5px] font-semibold text-[#7A5B14]">
                {voiceNotice}
              </div>
            )}

            {/* 하단 입력창 (마이크 음성 질문 + 텍스트 입력) */}
            <form
              onSubmit={handleSend}
              className="shrink-0 bg-white border-t border-[#E5DEC9] px-3 py-2.5 flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isLoading}
                title={isListening ? '음성 입력 멈춤' : '말로 질문하기'}
                aria-label={isListening ? '음성 입력 멈춤' : '말로 질문하기'}
                className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center border transition cursor-pointer disabled:opacity-40 ${
                  isListening
                    ? 'bg-red-500 text-white border-red-600 animate-pulse shadow-sm'
                    : 'bg-[#F6F2EB] text-[#7A5B14] border-[#DDD4C4] hover:border-[#C59B27] hover:bg-[#FDF8EC]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? '말씀해 주세요... 듣고 있습니다 🎙️' : '궁금한 점을 편하게 입력해 주세요...'}
                maxLength={300}
                disabled={isLoading}
                className="flex-1 min-w-0 bg-[#F6F2EB] text-[#211F1C] placeholder-[#8E8475] text-[14px] px-3.5 py-2.5 rounded-xl border border-[#DDD4C4] focus:outline-none focus:border-[#C59B27] transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                aria-label="질문 보내기"
                className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#C59B27] to-[#9E7614] hover:brightness-105 disabled:opacity-40 text-white flex items-center justify-center shadow-sm transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
