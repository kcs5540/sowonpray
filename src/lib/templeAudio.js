// 제주 소원사 범종 음향 합성기 및 24시간 힐링 오디오 재생 엔진
import { HEALING_AUDIO_TRACKS } from '../data/templeData'

// 실제 사찰 범종(에밀레종/대종) 고음질 사운드 재생 엔진
export function playBeomjongSound() {
  try {
    const audio = new Audio('/audio/beomjong.wav')
    audio.volume = 0.95
    const playPromise = audio.play()
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        playBeomjongAcousticSynth()
      })
    }
  } catch (e) {
    playBeomjongAcousticSynth()
  }
}

// 오프라인/오디오 파일 지연 시 한국 전통 대범종(에밀레종/신종)의 음향학적 맥놀이를 정밀 재현하는 물리 음향 합성기
export function playBeomjongAcousticSynth() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    // 1. 당목(나무 방망이) 타격 충격음 (저음 펀치 + 나무 타격 트랜지언트)
    const thumpOsc = ctx.createOscillator()
    const thumpGain = ctx.createGain()
    thumpOsc.type = 'sine'
    thumpOsc.frequency.setValueAtTime(210, now)
    thumpOsc.frequency.exponentialRampToValueAtTime(75, now + 0.08)
    thumpGain.gain.setValueAtTime(0.001, now)
    thumpGain.gain.linearRampToValueAtTime(0.65, now + 0.003)
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
    thumpOsc.connect(thumpGain)
    thumpGain.connect(ctx.destination)
    thumpOsc.start(now)
    thumpOsc.stop(now + 0.3)

    // 2. 당목-청동 접촉 노이즈 어택
    const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate)
    const noiseData = noiseBuffer.getChannelData(0)
    for (let i = 0; i < noiseBuffer.length; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.01))
    }
    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = noiseBuffer
    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.setValueAtTime(850, now)
    noiseFilter.Q.setValueAtTime(2.5, now)
    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.3, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)
    noiseSource.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noiseSource.start(now)

    // 3. 한국 범종의 핵심: 기음 맥놀이 (118.0Hz & 119.35Hz 간섭 현상 -> 1.35Hz 파동)
    // 범종각의 명동(울림통) 바닥 공명 (59Hz 서브 베이스)
    const subOsc = ctx.createOscillator()
    const subGain = ctx.createGain()
    subOsc.type = 'sine'
    subOsc.frequency.setValueAtTime(59.0, now)
    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(0.25, now + 0.02)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 6.0)
    subOsc.connect(subGain)
    subGain.connect(ctx.destination)
    subOsc.start(now)
    subOsc.stop(now + 6.1)

    // 주파수 및 배음 스펙트럼 (한국 청동 대범종 실측 데이터 기반)
    const partials = [
      { freq: 118.0, gain: 0.42, decay: 8.5 }, // 기음 A
      { freq: 119.35, gain: 0.40, decay: 8.5 }, // 기음 B (1.35Hz 맥놀이 생성)
      { freq: 236.2, gain: 0.28, decay: 7.0 },  // 2차 배음 A
      { freq: 238.1, gain: 0.26, decay: 7.0 },  // 2차 배음 B (맥놀이)
      { freq: 354.5, gain: 0.20, decay: 5.5 },  // 3차 배음
      { freq: 357.2, gain: 0.17, decay: 5.5 },
      { freq: 512.0, gain: 0.14, decay: 4.2 },  // 맑은 청동 광채음
      { freq: 674.0, gain: 0.10, decay: 3.5 },
      { freq: 885.0, gain: 0.07, decay: 2.8 },
      { freq: 1120.0, gain: 0.05, decay: 2.2 },
      { freq: 1450.0, gain: 0.03, decay: 1.6 }
    ]

    partials.forEach(({ freq, gain, decay }) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)

      g.gain.setValueAtTime(0.001, now)
      g.gain.linearRampToValueAtTime(gain, now + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay)

      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + decay + 0.1)
    })
  } catch (e) {
    // 오디오 컨텍스트 제한 시 무시
  }
}

// 기존 싱잉볼 호출과의 하위 호환성을 위한 별칭
export const playSingingBowlSound = playBeomjongSound

// 24시간 백그라운드 힐링 오디오 정식 음원 재생 엔진
export class HealingAudioEngine {
  constructor() {
    this.currentTrack = null
    this.isPlaying = false
    this.htmlAudio = null
    this.voiceTimeout = null
    this.voiceEnabled = true
  }

  setupMediaSession(track) {
    if ('mediaSession' in navigator && track) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: '제주 소원사 (공공저작물 정식음원)',
          album: '제주 소원사 24시간 법음관',
          artwork: [
            { src: '/images/moktak_icon.png', sizes: '512x512', type: 'image/png' },
          ],
        })
        navigator.mediaSession.playbackState = 'playing'
      } catch (e) {}
    }
  }

  speakTrackVoice(text) {
    if (!this.voiceEnabled || !text) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const clean = String(text)
        .replace(/[《》“”"']/g, ' ')
        .replace(/\.\s*/g, '. ... ')
        .trim()
      const u = new SpeechSynthesisUtterance(clean)
      u.lang = 'ko-KR'
      u.pitch = 0.62 // 깊고 장엄한 스님 저음
      u.rate = 0.78 // 여유롭고 차분한 독송 속도

      const voices = window.speechSynthesis.getVoices()
      const koVoices = voices.filter(
        (v) => v.lang && (v.lang.toLowerCase().includes('ko') || v.lang.toLowerCase().includes('kr'))
      )
      const male =
        koVoices.find((v) =>
          /male|injoon|minsoo|kpb|kod|cjm|nam|man|남성/i.test(`${v.name} ${v.voiceURI}`)
        ) || koVoices[0]
      if (male) u.voice = male

      u.onend = () => {
        // 낭독이 끝나고도 아직 재생 중이고 음성이 켜져 있으면, 4초 여운 뒤 경건하게 반복 낭독
        if (this.isPlaying && this.voiceEnabled && this.currentTrack) {
          this.voiceTimeout = setTimeout(() => {
            const current = HEALING_AUDIO_TRACKS.find((t) => t.id === this.currentTrack)
            if (current?.voiceText && this.isPlaying && this.voiceEnabled) {
              this.speakTrackVoice(current.voiceText)
            }
          }, 4000)
        }
      }
      u.onerror = () => {}

      window.speechSynthesis.speak(u)
    } catch (e) {}
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = enabled
    if (!enabled) {
      if (this.voiceTimeout) {
        clearTimeout(this.voiceTimeout)
        this.voiceTimeout = null
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch (e) {}
      }
    } else if (this.isPlaying && this.currentTrack) {
      const current = HEALING_AUDIO_TRACKS.find((t) => t.id === this.currentTrack)
      if (current?.voiceText) {
        this.speakTrackVoice(current.voiceText)
      }
    }
  }

  stopAll() {
    if (this.voiceTimeout) {
      clearTimeout(this.voiceTimeout)
      this.voiceTimeout = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch (e) {}
    }
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause()
        this.htmlAudio.currentTime = 0
      } catch (e) {}
      this.htmlAudio = null
    }
    this.isPlaying = false
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused'
      } catch (e) {}
    }
  }

  playTrack(trackId, voiceEnabled = true) {
    this.stopAll()
    this.isPlaying = true
    this.currentTrack = trackId
    this.voiceEnabled = voiceEnabled

    const trackInfo = HEALING_AUDIO_TRACKS.find((t) => t.id === trackId)
    if (!trackInfo) return

    this.setupMediaSession(trackInfo)

    if (trackInfo.audioUrl) {
      try {
        const audio = new Audio(trackInfo.audioUrl)
        audio.loop = true
        audio.volume = 0.95
        const p = audio.play()
        if (p !== undefined) {
          p.catch((err) => {
            console.warn('Audio playback error:', err)
          })
        }
        this.htmlAudio = audio
      } catch (e) {
        console.error('Audio init error:', e)
      }
    }

    if (voiceEnabled && trackInfo.voiceText) {
      this.speakTrackVoice(trackInfo.voiceText)
    }
  }
}

export const healingAudioEngine = new HealingAudioEngine()
