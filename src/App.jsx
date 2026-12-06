import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import {
  Flame,
  Sparkles,
  BookOpen,
  Users,
  Settings,
  Phone,
  Copy,
  CheckCircle2,
  Award,
  Heart,
  Volume2,
  ShieldCheck,
  RefreshCw,
  Download,
  Bell,
  Megaphone,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  Coffee,
  ExternalLink,
  UserCheck,
  TrendingUp,
  PlusCircle,
  Plus,
  User,
  LogOut,
  KeyRound,
  Save,
  UserPlus,
  Calendar,
  Globe,
  Play,
  Pause,
  Clock,
  Headphones,
  Moon,
  VolumeX,
  Maximize2,
  Printer,
  HelpCircle,
  QrCode,
  Network,
  Calculator,
  Share2,
  X,
  ListMusic,
  Check,
  FileText,
  MessageSquare,
  Edit3,
  Trash2,
  Upload,
  CreditCard,
  MapPin,
  Eye,
  EyeOff,
  Landmark,
} from 'lucide-react'
import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import {
  canAccessMobileAdmin,
  canAccessPcErp,
  isSuperAdmin,
  formatMemberDisplay,
  getMemberBadgeLabel,
  getMemberDisplayTitle,
} from './lib/memberDisplay'
import BusinessCardModal from './components/BusinessCardModal'
import MobileCardTab from './components/Tabs/MobileCardTab'
import LanternTab from './components/Tabs/LanternTab'
import BulsaTab from './components/Tabs/BulsaTab'
import SutraTab from './components/Tabs/SutraTab'
import AgentTab from './components/Tabs/AgentTab'
import HomeTab from './components/Tabs/HomeTab'
import SowonsaSanctuaryModal from './components/Meditate/SowonsaSanctuaryModal'
import ProfileTab from './components/Tabs/ProfileTab'
import AiJongmusoChat from './components/Chat/AiJongmusoChat'
import { awardMerit, MERIT_RULES, getDailyMeritInfo, grantMerit, fetchTodayLedger, getTodayKey, getKoreaTime, fetchTempleMeritPolicy, getActiveMeritPolicy, subscribeMeritPolicy } from './lib/meritSystem'
import { recordAnonymousVisit } from './lib/visitTracker'
import { playMoktakSound, preloadMoktakAudio, prefetchMoktakBytes } from './lib/moktakAudio'
import {
  notifyPrayerSubmission,
  notifyPrayerCancellation,
  notifyVisitReservation,
} from './lib/smsNotifier'
// 관리자 전용 화면은 필요할 때만 불러옵니다 (배포 직후 구버전 캐시로 청크 로드 실패 시 1회 자동 새로고침 복구)
const lazyWithRetry = (importFn) =>
  lazy(() =>
    importFn().catch((err) => {
      const msg = String(err?.message || err || '')
      const isChunkError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('Loading chunk')
      if (isChunkError && typeof window !== 'undefined') {
        const lastReload = Number(sessionStorage.getItem('sowonpray_chunk_reload_at') || 0)
        if (Date.now() - lastReload > 15000) {
          sessionStorage.setItem('sowonpray_chunk_reload_at', String(Date.now()))
          window.location.reload()
          return new Promise(() => {})
        }
      }
      throw err
    })
  )
const AdminERPView = lazyWithRetry(() => import('./components/Admin/AdminERPView'))
const MobileAdminView = lazyWithRetry(() => import('./components/Admin/MobileAdminView'))
const ProposalView = lazyWithRetry(() => import('./components/Proposal/ProposalView'))
const AdminLoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#12100E] text-[#F5D061] text-sm font-semibold">
    관리 화면을 불러오는 중입니다...
  </div>
)
import MemberDetailModal from './components/Admin/MemberDetailModal'
import {
  SettlementModal,
  SettlementEditModal,
  SettlementConfirmModal,
} from './components/Admin/SettlementModals'
import {
  IndividualRecordPrintModal,
  IndeungNameplatePrintModal,
  SasiPrayerPrintModal,
  MemberDirectoryPrintModal,
} from './components/PrintModals'

import {
  DEFAULT_TEMPLE_ID,
  INITIAL_MEMBERS,
  INITIAL_PRAYERS,
  INITIAL_SETTLEMENTS,
  INITIAL_VISITS,
  extractPhone8Code,
  formatPhone11,
  parseNameAndDharmaName,
  computeZodiacAndGanji,
  supabase,
} from './lib/supabase'

import {
  HERO_SLIDES,
  PRAYER_CATEGORY_TEMPLATES,
  INITIAL_NOTICES,
  VISIT_TIME_SLOTS,
  DAILY_QUOTES,
  SUTRA_LIST,
  LOTUS_FORTUNES,
  WISDOM_BY_MOOD,
  SUTRA_STUDY_LESSONS,
  BUDDHIST_QUIZZES,
  HEALING_AUDIO_TRACKS,
} from './data/templeData'
import {
  playBeomjongSound,
  playSingingBowlSound,
  healingAudioEngine,
} from './lib/templeAudio'
import OrganizationTreeView from './components/OrganizationTreeView'
import { getTodayLunarAndJaeil } from './lib/lunarCalendar'
import { LotusNavIcon, SanctuaryNavIcon } from './components/NavIcons'
import MeritCertModal from './components/Modals/MeritCertModal'
import { NoticeDetailModal, NoticeListModal } from './components/Modals/NoticeModals'
import Moktak108Modal from './components/Modals/Moktak108Modal'
import FullAudioModal from './components/Modals/FullAudioModal'
import TossCheckoutModal from './components/Modals/TossCheckoutModal'
import PrayerSuccessModal from './components/Modals/PrayerSuccessModal'
import VisitSuccessModal from './components/Modals/VisitSuccessModal'
import UnifiedAdminModal from './components/Admin/UnifiedAdminModal'
import AdminTab from './components/Tabs/AdminTab'
import { HoehangModal, AlreadyLitModal } from './components/Modals/LanternStatusModals'
import BulsaCategorySheet from './components/Modals/BulsaCategorySheet'

const _latestMeritByCode = {}

export default function App() {
  // 📊 익명 방문자(비로그인 포함) 1일 1회 고유 집계 + 유입 경로 자동 기록
  useEffect(() => {
    recordAnonymousVisit()
  }, [])

  // 탭 상태: 'home' | 'lantern' | 'sanctuary' | 'sutra' | 'bulsa' | 'agent' | 'admin' | 'profile' | 'card' (경로 /lantern·/profile 등 및 ?tab= 및 새로고침 세션 복원 모두 지원)
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab')
      if (tabParam && ['home', 'lantern', 'sanctuary', 'sutra', 'bulsa', 'agent', 'admin', 'profile', 'card'].includes(tabParam)) {
        return tabParam
      }
      if (params.get('sanctuary') === 'true') return 'sanctuary'
      const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/'
      if (cleanPath === '/lantern') return 'lantern'
      if (cleanPath === '/sanctuary') return 'sanctuary'
      if (cleanPath === '/bulsa') return 'bulsa'
      if (cleanPath === '/sutra') return 'sutra'
      if (cleanPath === '/profile') return 'profile'
      if (cleanPath === '/card') return 'card'
      if (cleanPath === '/agent') return 'agent'
      if (cleanPath === '/admin') return 'admin'

      try {
        const savedTab = sessionStorage.getItem('sowonsa_active_tab')
        if (savedTab && ['home', 'lantern', 'sanctuary', 'sutra', 'bulsa', 'agent', 'admin', 'profile', 'card'].includes(savedTab)) {
          return savedTab
        }
      } catch (e) {}
    }
    return 'home'
  })

  // 공개 탭 전환 시 페이지별 <title> · description · canonical · URL 경로 동기화 (결제 콜백·관리자 모드 제외)
  useEffect(() => {
    if (typeof window === 'undefined' || isStandaloneAdmin || showMobileAdmin || isProposalView) return
    const TAB_META = {
      home: {
        path: '/',
        title: '제주소원사 모바일 법당 | 소원등 켜기 & 사시예불 축원 기도도량',
        description:
          '간절한 한 가지 소원이 이루어지는 소원성취 기도도량 제주 소원사 모바일 법당입니다. 무료 소원등 켜기, 매일 오전 10시 대웅전 사시예불 축원, 1년 인등, 영구위패봉안, 천도재, 생전예수재, 한 줄 사경, 108 목탁 명상.',
      },
      lantern: {
        path: '/lantern',
        title: '무료 소원등 켜기 & 대웅전 사시예불 축원 | 제주 소원사',
        description:
          '제주 소원사 대웅전 부처님 전에 무료 디지털 소원등을 켜고 매일 오전 10시 사시예불 축원을 받으세요.',
      },
      sanctuary: {
        path: '/sanctuary',
        title: '제주 소원사 대웅전 참배 & 삼존불 108배·목탁·염주 수행 | 제주 소원사',
        description:
          '제주 소원사 대웅전 실시간 참배, 삼존불 108배 정진, 박달목탁 타종, 108 침향목 단주 굴리기, 24시간 도량 명상음악.',
      },
      bulsa: {
        path: '/bulsa',
        title: '상시 기도·공덕 불사(1년 인등·영구위패·천도재·반려동물 천도) | 제주 소원사',
        description:
          '제주 소원사 1년 가족 인등, 영구위패봉안, 49재, 천도재, 기일 제사, 생전예수재, 백미 공양미 및 반려동물 49재·천도재·영구 추모 위패 맞춤 상담 안내.',
      },
      sutra: {
        path: '/sutra',
        title: '한 줄 사경·108 목탁 명상·불교 경전 공부 | 제주 소원사',
        description:
          '반야심경 한 줄 사경, 108 목탁 명상, 오늘의 불교 명언과 경전 공부로 마음의 평안을 찾는 제주 소원사 수행 공간.',
      },
      profile: {
        path: '/profile',
        title: '내 정보 & 공덕 확인 | 제주 소원사 모바일 법당',
        description:
          '제주 소원사 디지털 신도증, 나의 신행 복덕 공덕금, 소원등 점등 및 정진 기록 확인 공간입니다.',
      },
      card: {
        path: '/card',
        title: '소원사 모바일 전자명함 | 제주 소원사',
        description:
          '제주 소원사 신도 모바일 전자명함 및 포교 안내.',
      },
      agent: {
        path: '/agent',
        title: '포교원 포교사 관리실 | 제주 소원사',
        description:
          '제주 소원사 포교사 전용 대시보드 및 인연 전법 현황.',
      },
      admin: {
        path: '/admin',
        title: '종무행정 관리실 | 제주 소원사',
        description:
          '제주 소원사 종무행정 및 사시예불 축원 관리 시스템.',
      },
    }

    // 세션스토리지에 현재 활성 탭 영구 동기화 (새로고침 시 탭 유지)
    try {
      sessionStorage.setItem('sowonsa_active_tab', activeTab)
    } catch (e) {}

    const meta = TAB_META[activeTab]
    if (!meta) return

    document.title = meta.title
    const descEl = document.querySelector('meta[name="description"]')
    if (descEl) descEl.setAttribute('content', meta.description)
    const canonicalEl = document.querySelector('link[rel="canonical"]')
    if (canonicalEl) canonicalEl.setAttribute('href', `https://sowonpray.vercel.app${meta.path}`)

    const params = new URLSearchParams(window.location.search)
    if (params.has('paymentKey') || params.get('tab') === 'admin') return
    params.delete('tab')
    const qs = params.toString()
    const nextUrl = qs ? `${meta.path}?${qs}` : meta.path
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl)
    }
  }, [activeTab])
  const [heroSlideIdx, setHeroSlideIdx] = useState(0)
  // 🪪 [소원사 모바일 전자명함 시스템] 전용 상태
  const [showBusinessCardModal, setShowBusinessCardModal] = useState(false)
  const [businessCardTarget, setBusinessCardTarget] = useState(null)

  // 📜 [전국 사찰 B2B 모바일법당 제안서 뷰 모드]: /proposal 또는 ?tab=proposal
  const [isProposalView, setIsProposalView] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.replace(/\/+$/, '')
      const s = window.location.search
      return p === '/proposal' || p === '/b2b' || s.includes('tab=proposal') || s.includes('tab=b2b')
    }
    return false
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const p = window.location.pathname.replace(/\/+$/, '') || '/'
      const s = window.location.search
      setIsProposalView(p === '/proposal' || p === '/b2b' || s.includes('tab=proposal') || s.includes('tab=b2b'))

      // 브라우저 뒤로가기 / 앞으로가기 시 활성 탭 즉시 동기화
      const params = new URLSearchParams(s)
      const tabParam = params.get('tab')
      if (tabParam && ['home', 'lantern', 'sanctuary', 'sutra', 'bulsa', 'agent', 'admin', 'profile', 'card'].includes(tabParam)) {
        setActiveTab(tabParam)
        return
      }
      if (p === '/lantern') setActiveTab('lantern')
      else if (p === '/sanctuary') setActiveTab('sanctuary')
      else if (p === '/bulsa') setActiveTab('bulsa')
      else if (p === '/sutra') setActiveTab('sutra')
      else if (p === '/profile') setActiveTab('profile')
      else if (p === '/card') setActiveTab('card')
      else if (p === '/agent') setActiveTab('agent')
      else if (p === '/admin') setActiveTab('admin')
      else if (p === '/') setActiveTab('home')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (isProposalView && typeof document !== 'undefined') {
      document.title = '차세대 사찰 모바일법당 & 스마트 종무 시스템 도입 제안서 | 제주소원사 전국 포교위원회 · 제주AI파트너'
    }
  }, [isProposalView])

  // 🏛️ [독립형 종무행정 ERP 모드]: URL이 /admin 또는 ?tab=admin 일 때 모바일 틀을 벗어나 PC 100% 와이드 단독 전산 화면으로 가동
  const [isStandaloneAdmin, setIsStandaloneAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname
      const s = window.location.search
      return p === '/admin' || p.startsWith('/admin') || s.includes('tab=admin')
    }
    return false
  })
  const [showMobileAdmin, setShowMobileAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname
      const s = window.location.search
      return p === '/mobile-admin' || s.includes('tab=mobile-admin')
    }
    return false
  })
  const [erpTab, setErpTab] = useState('desk') // 'desk' | 'seatmap' | 'search' | 'register' | 'excel' | 'settlement'

  // 소원사 통합 전산 모달 상태 ('common': 1.포교사 공통, 'head': 2.포교위원장, 'temple': 3.사찰본부, 'master': 4.최고관제)
  const [showUnifiedAdminModal, setShowUnifiedAdminModal] = useState(false)
  const [adminModalTab, setAdminModalTab] = useState('common')

  // 24시간 힐링 법음 & 수면 명상 오디오 플레이어 상태 (기본: 천년고찰 박달나무 실물 목탁 원음)
  const [healingAudioTrack, setHealingAudioTrack] = useState('rhythmic_moktak')
  const [isHealingPlaying, setIsHealingPlaying] = useState(false)
  const [isHealingVoiceOn, setIsHealingVoiceOn] = useState(true) // 스님 음성 낭독 기본 켜짐
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false) // 홈 화면 대안1: 기본 슬림 바, 터치 시 펼침
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState(null) // null | 15 | 30 | 60
  const [sleepTimerSecondsLeft, setSleepTimerSecondsLeft] = useState(0)
  const [showFullAudioModal, setShowFullAudioModal] = useState(false)

  // 108 목탁 멍 & 손안의 염주 정진 모달 상태
  const [show108MoktakModal, setShow108MoktakModal] = useState(false)
  const [moktak108Count, setMoktak108Count] = useState(0)
  const [isMoktakAnimating, setIsMoktakAnimating] = useState(false)
  const [moktakRipples, setMoktakRipples] = useState([])
  const [moktakFloatingTexts, setMoktakFloatingTexts] = useState([])
  const [is108Completed, setIs108Completed] = useState(false)
  const [isAutoMoktakOn, setIsAutoMoktakOn] = useState(false)

  // ✨ 나의 신행 복덕 보시금 세부 적립 내역 접기/펼치기 상태 (기본 접힘, 터치 시 한 줄씩 펼침)
  const [isRewardDetailOpen, setIsRewardDetailOpen] = useState(false)

  // 수면 타이머 카운트다운 및 자동 종료
  useEffect(() => {
    if (!isHealingPlaying || !sleepTimerMinutes) {
      setSleepTimerSecondsLeft(0)
      return
    }
    const interval = setInterval(() => {
      setSleepTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          healingAudioEngine.stopAll()
          setIsHealingPlaying(false)
          setSleepTimerMinutes(null)
          showToast('🌙 수면 타이머가 완료되어 법음이 편안하게 종료되었습니다. 편안한 밤 되세요.')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isHealingPlaying, sleepTimerMinutes])

  const handleToggleHealingPlay = (trackId = null) => {
    const targetTrack = trackId || healingAudioTrack
    if (isHealingPlaying && targetTrack === healingAudioTrack) {
      healingAudioEngine.stopAll()
      setIsHealingPlaying(false)
    } else {
      setHealingAudioTrack(targetTrack)
      healingAudioEngine.playTrack(targetTrack, isHealingVoiceOn)
      setIsHealingPlaying(true)
      playSingingBowlSound()
    }
  }

  const handleToggleHealingVoice = () => {
    const next = !isHealingVoiceOn
    setIsHealingVoiceOn(next)
    healingAudioEngine.setVoiceEnabled(next)
    showToast(
      next
        ? '🔊 스님 음성 낭독이 켜졌습니다.'
        : '🔇 스님 음성이 꺼지고 배경 정진음만 재생됩니다.'
    )
  }

  const handleSetSleepTimer = (minutes) => {
    if (sleepTimerMinutes === minutes) {
      setSleepTimerMinutes(null)
      setSleepTimerSecondsLeft(0)
      showToast('⏰ 수면 타이머가 해제되었습니다. 연속 재생됩니다.')
    } else {
      setSleepTimerMinutes(minutes)
      setSleepTimerSecondsLeft(minutes * 60)
      if (!isHealingPlaying) {
        handleToggleHealingPlay(healingAudioTrack)
      }
      showToast(`🌙 ${minutes}분 후 자동 종료 수면 타이머가 설정되었습니다.`)
    }
  }

  // 모바일 잠금화면 & 알림센터 미디어 세션 컨트롤 바인딩
  useEffect(() => {
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => {
          if (!isHealingPlaying) handleToggleHealingPlay(healingAudioTrack)
        })
        navigator.mediaSession.setActionHandler('pause', () => {
          if (isHealingPlaying) handleToggleHealingPlay(healingAudioTrack)
        })
        navigator.mediaSession.setActionHandler('stop', () => {
          healingAudioEngine.stopAll()
          setIsHealingPlaying(false)
        })
        navigator.mediaSession.setActionHandler('previoustrack', () => {
          const idx = HEALING_AUDIO_TRACKS.findIndex((t) => t.id === healingAudioTrack)
          const prevIdx = (idx - 1 + HEALING_AUDIO_TRACKS.length) % HEALING_AUDIO_TRACKS.length
          handleToggleHealingPlay(HEALING_AUDIO_TRACKS[prevIdx].id)
        })
        navigator.mediaSession.setActionHandler('nexttrack', () => {
          const idx = HEALING_AUDIO_TRACKS.findIndex((t) => t.id === healingAudioTrack)
          const nextIdx = (idx + 1) % HEALING_AUDIO_TRACKS.length
          handleToggleHealingPlay(HEALING_AUDIO_TRACKS[nextIdx].id)
        })
      } catch (e) {}
    }
  }, [healingAudioTrack, isHealingPlaying])

  // 대웅전 실물 박달나무 목탁 오디오 메모리 프리로드 (0ms 지연 타격 준비)
  useEffect(() => {
    prefetchMoktakBytes()
    const unlock = () => {
      preloadMoktakAudio()
    }
    window.addEventListener('pointerdown', unlock, { once: true, passive: true })
    window.addEventListener('touchstart', unlock, { once: true, passive: true })
    window.addEventListener('keydown', unlock, { once: true, passive: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('touchstart', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

// [소원사 DB 원장 존중 규격 v2]
// - role, admin_level, display_title, parent_code 등 모든 신도 속성은 Supabase DB 값을 100% 존중합니다.
// - 프론트엔드에서 특정 인물의 역할·직책을 임의로 덮어쓰지 않습니다.
function normalizeMemberHierarchy(m) {
  if (!m) return m
  const role = m.role || 'believer'
  // 최상위 사찰 원장 계정(parent_code가 명시적으로 null인 temple_admin)은 그대로 유지
  if (role === 'temple_admin' && !m.parent_code) {
    return { ...m, role, parent_code: null }
  }
  return {
    ...m,
    role,
    parent_code: m.parent_code || '33065540',
  }
}

// 상대 시간 또는 일자 포맷터 (예: '오늘 17:19', '어제 14:30', '2026.10.30')
function formatRelativeOrDate(dateStr) {
  if (!dateStr) return '최근'
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    const now = new Date()
    const isToday = d.toDateString() === now.toDateString()
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    const isYesterday = d.toDateString() === yesterday.toDateString()

    const hours = String(d.getHours()).padStart(2, '0')
    const mins = String(d.getMinutes()).padStart(2, '0')

    if (isToday) return `오늘 ${hours}:${mins}`
    if (isYesterday) return `어제 ${hours}:${mins}`

    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${d.getFullYear()}.${m}.${day}`
  } catch {
    return dateStr
  }
}

  // 전체 통합 회원 DB 상태 (신도 + 포교사 + 본부 + 관리자)
  const [members, setMembers] = useState(() => {
    try {
      localStorage.removeItem('sowonpray_members_v5')
      localStorage.removeItem('sowonpray_members_v6')
      localStorage.removeItem('sowonpray_members_v7')
      localStorage.removeItem('sowonpray_members_v8')
      localStorage.removeItem('sowonpray_members_v9')
      const saved = localStorage.getItem('sowonpray_members_v10')

      // 레거시 108 더미 캐시 안전 제거
      try {
        const c33 = localStorage.getItem('sowonpray_merit_33065540')
        if (c33 && Number(c33) > 100) localStorage.removeItem('sowonpray_merit_33065540')
        localStorage.removeItem('sowonpray_merit_82341088')
      } catch (e) {}

      if (saved) {
        const parsed = JSON.parse(saved)
        const cleaned = parsed
          .filter((m) => m.code !== '49121083' && m.code !== '74200267')
          .map((m) => (m.parent_code === '49121083' || m.parent_code === '74200267' ? { ...m, parent_code: '55570267' } : m))
          .map(normalizeMemberHierarchy)
        const seen = new Set()
        const unique = cleaned.filter((m) => {
          if (seen.has(m.code)) return false
          seen.add(m.code)
          return true
        })
        return unique
      }
      return INITIAL_MEMBERS.map(normalizeMemberHierarchy)
    } catch {
      return INITIAL_MEMBERS.map(normalizeMemberHierarchy)
    }
  })

  const [prayers, setPrayers] = useState(() => {
    localStorage.removeItem('sowonpray_prayers_v4'); const saved = localStorage.getItem('sowonpray_prayers_v5')
    return saved ? JSON.parse(saved) : INITIAL_PRAYERS
  })

  const [settlements, setSettlements] = useState(() => {
    const saved = localStorage.getItem('sowonpray_settlements_v3')
    return saved ? JSON.parse(saved) : INITIAL_SETTLEMENTS
  })

  const [visits, setVisits] = useState(() => {
    const saved = localStorage.getItem('sowonpray_visits_v3')
    return saved ? JSON.parse(saved) : INITIAL_VISITS
  })

  // 소원사 도량 공지사항 상태 (LocalStorage + 초기공지 3선 연동)
  const [notices, setNotices] = useState(() => {
    try {
      const saved = localStorage.getItem('sowonpray_notices_v1')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
      return INITIAL_NOTICES
    } catch {
      return INITIAL_NOTICES
    }
  })
  const [activeNoticeIdx, setActiveNoticeIdx] = useState(0) // 롤링 공지 인덱스
  const [selectedNotice, setSelectedNotice] = useState(null) // 상세 모달용 선택된 공지
  const [showNoticeModal, setShowNoticeModal] = useState(false) // 공지사항 상세 모달 열림 여부
  const [showNoticeListModal, setShowNoticeListModal] = useState(false) // 전체 공지 목록 모달
  const [adminNoticeCategory, setAdminNoticeCategory] = useState('법회')
  const [adminNoticeTitle, setAdminNoticeTitle] = useState('')
  const [adminNoticeContent, setAdminNoticeContent] = useState('')
  const [adminNoticeTargetTab, setAdminNoticeTargetTab] = useState('lantern')
  const [adminNoticeCtaLabel, setAdminNoticeCtaLabel] = useState('소원등 켜고 축원 올리기 ▶')

  // 총괄 다이나믹 수당 요율 상태 (김철수 대표님 5% 포함 100% 배분)
  const [commissionRules, setCommissionRules] = useState(() => {
    const saved = localStorage.getItem('sowonpray_rules')
    return saved
      ? JSON.parse(saved)
      : {
          rate1st: 30,
          rate2nd: 10,
          rate3rd: 5,
          ratePlatform: 5,
          rateTemple: 50,
        }
  })

  // 접속 시 URL ?ref=뒤8자리 포교사 코드 감지 및 저장
  const [referralCode] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const refParam = params.get('ref')
    const savedRef = localStorage.getItem('sowonpray_locked_ref_v3')
    if (refParam) {
      const normalized = extractPhone8Code(refParam)
      localStorage.setItem('sowonpray_locked_ref_v3', normalized)
      return normalized
    }
    return savedRef || '33065540'
  })

  // 현재 로그인된 본인 계정 코드 (자동 로그인 유지 / 신규 방문자는 null 게스트 상태로 시작)
  const [currentUserCode, setCurrentUserCode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const savedUser = localStorage.getItem('sowonpray_current_user_v3')

      // 1) 이전 버전에서 자동 주입되었던 테스트 더미 계정('82341088', 이정숙)은 깨끗이 초기화
      if (savedUser === '82341088') {
        localStorage.removeItem('sowonpray_current_user_v3')
        return null
      }

      // 2) 카카오톡 초대 링크(?ref=...)로 유입된 신규 방문자는 무조건 게스트(null) 상태로 시작하여 성명/전화번호 빈칸 유지
      if (params.get('ref') && (!savedUser || savedUser === 'null' || savedUser.trim() === '')) {
        return null
      }

      // 3) 저장된 회원 코드가 유효하게 존재하면 유지, 없으면 null 게스트 상태
      return (savedUser && savedUser !== 'null' && savedUser.trim() !== '') ? savedUser : null
    } catch (e) {
      return null
    }
  })

  // 현재 로그인된 회원 객체
  const currentUser = useMemo(() => {
    if (!currentUserCode) return null
    return members.find((m) => m.code === currentUserCode) || null
  }, [members, currentUserCode])

  // 📊 [장기 활성 신도(MAU) & 최초 유입 경로(utm_source) 자동 DB 기록]
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const existingUtm = localStorage.getItem('sowonpray_utm_source_v1')
      if (!existingUtm) {
        const params = new URLSearchParams(window.location.search)
        const utmParam = (params.get('utm_source') || params.get('src') || '').trim().toLowerCase()
        const refParam = params.get('ref')
        const refUrl = (document.referrer || '').toLowerCase()
        let detected = utmParam
        if (!detected) {
          if (refUrl.includes('youtube.com') || refUrl.includes('youtu.be')) detected = 'youtube_shorts'
          else if (refUrl.includes('blog.naver.com') || refUrl.includes('m.blog.naver.com')) detected = 'naver_blog'
          else if (refUrl.includes('naver.com')) detected = 'naver_search'
          else if (refUrl.includes('instagram.com')) detected = 'insta_reels'
          else if (refUrl.includes('threads.net')) detected = 'threads'
          else if (refUrl.includes('kakao') || /KAKAOTALK/i.test(navigator.userAgent || '')) detected = 'kakao'
          else if (refParam) detected = 'referral_link'
          else detected = 'direct'
        }
        localStorage.setItem('sowonpray_utm_source_v1', detected)
      }
    } catch {}
  }, [])

  useEffect(() => {
    if (!supabase || !currentUser?.code) return
    const throttleKey = `sowonpray_last_active_${currentUser.code}`
    const lastPing = Number(sessionStorage.getItem(throttleKey) || 0)
    const nowMs = Date.now()
    // 10분당 최대 1회만 갱신 (DB 부하 방지 + 정확한 실시간 활성 신도 기록)
    if (nowMs - lastPing < 10 * 60 * 1000) return

    sessionStorage.setItem(throttleKey, String(nowMs))
    const nowIso = new Date(nowMs).toISOString()
    const payload = { last_active_at: nowIso }

    if (!currentUser.utm_source) {
      try {
        const savedUtm = localStorage.getItem('sowonpray_utm_source_v1')
        if (savedUtm) payload.utm_source = savedUtm
      } catch {}
    }

    supabase
      .from('members')
      .update(payload)
      .eq('code', currentUser.code)
      .then(() => {
        setMembers((prev) =>
          (prev || []).map((m) => (m.code === currentUser.code ? { ...m, ...payload } : m))
        )
      })
      .catch(() => {})
  }, [currentUser?.code, currentUser?.utm_source])

  // 관리자/위원장 목록 필터링 (양영문 신도회장, 김철수·유광수·오다혜·임평종 포교위원장)
  const agents = useMemo(() => {
    return members.filter(
      (m) =>
        m.role === 'agent' ||
        m.role === 'temple_admin' ||
        m.role === 'master'
    )
  }, [members])

  // 현재 회원의 담당(인도) 포교사 객체
  const currentLockedAgent = useMemo(() => {
    const targetCode = currentUser?.parent_code || referralCode || '33065540'
    return (
      members.find((m) => m.code === targetCode) ||
      members.find((m) => m.code === '33065540') ||
      members[0]
    )
  }, [members, currentUser, referralCode])

  // 알림 토스트 메시지
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)
  const showToast = (msg, duration = 6000) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(null), duration)
  }

  // 💬 카카오 최초 신규 가입 시 전화번호 연동 모달 상태
  const [kakaoPendingUser, setKakaoPendingUser] = useState(null)
  const [kakaoPhoneInput, setKakaoPhoneInput] = useState('')

  // 💬 카카오 로그인 공식 OAuth 인가 콜백 감지 (?code=XXXXX)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const kakaoCode = params.get('code')
    if (!kakaoCode) return

    // 즉시 브라우저 URL에서 code 파라미터 깔끔하게 제거 (중복 요청 방지)
    const cleanUrl = window.location.origin + window.location.pathname
    window.history.replaceState({}, '', cleanUrl)

    showToast('카카오톡 계정을 안전하게 확인하고 있습니다...')

    const redirectUri = window.location.origin.includes('localhost')
      ? window.location.origin
      : 'https://sowonpray.vercel.app'

    fetch(`/api/kakao-login?code=${encodeURIComponent(kakaoCode)}&redirect_uri=${encodeURIComponent(redirectUri)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          console.warn('Kakao login api response error:', data)
          showToast('카카오 계정 인증에 실패했습니다. 전화번호로 로그인해 주세요.')
          return
        }

        const { id: kakaoId, nickname, profile_image: profileImg } = data.user

        // 1) 기존 회원 중 카카오 고유 ID가 연결된 '유효한 전화번호 계정(8자리)'이 있는지 확인
        const existing = members.find(
          (m) =>
            m.extra_data?.kakao_id === kakaoId &&
            !m.code.startsWith('K') &&
            m.phone &&
            !m.phone.includes('0000')
        )

        if (existing) {
          setCurrentUserCode(existing.code)
          try {
            localStorage.setItem('sowonpray_remember_login', 'true')
            localStorage.setItem('sowonpray_saved_login_id', existing.phone || existing.code)
            localStorage.setItem('sowonpray_saved_login_pw', existing.password_pin || '0000')
          } catch (e) {}
          playSingingBowlSound()
          showToast(`🙏 성불하세요, ${existing.name} 불자님! 본인 계정으로 카카오 로그인되었습니다.`)
          setActiveTab('home')
          return
        }

        // 2) 아직 전화번호와 통합되지 않은 카카오 계정이면 -> 전화번호 입력 팝업으로 즉시 본 계정 연동!
        setKakaoPendingUser({ id: kakaoId, nickname, profile_image: profileImg })
      })
      .catch((err) => {
        console.error('Kakao callback error:', err)
        showToast('카카오 로그인 처리 중 오류가 발생했습니다.')
      })
  }, [members])

  // 💬 카카오 전화번호 입력 완료 & 소원사 8자리 신도 코드 확정 핸들러
  const handleConfirmKakaoPhone = () => {
    const rawCode8 = extractPhone8Code(kakaoPhoneInput)
    if (rawCode8.length !== 8) {
      showToast('휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)')
      return
    }

    if (!kakaoPendingUser) return

    const { id: kakaoId, nickname, profile_image: profileImg } = kakaoPendingUser

    // 1) 이미 해당 전화번호 8자리로 등록된 기존 회원이 있는 경우: 카카오 계정 즉시 연동!
    const existing = members.find((m) => m.code === rawCode8)
    if (existing) {
      const updated = {
        ...existing,
        extra_data: {
          ...(existing.extra_data || {}),
          kakao_id: kakaoId,
          profile_image: profileImg || existing.extra_data?.profile_image,
          is_kakao_user: true,
        },
      }
      setMembers((prev) => prev.map((m) => (m.code === rawCode8 ? updated : m)))
      setCurrentUserCode(rawCode8)
      try {
        localStorage.setItem('sowonpray_remember_login', 'true')
        localStorage.setItem('sowonpray_saved_login_id', existing.phone || rawCode8)
        localStorage.setItem('sowonpray_saved_login_pw', existing.password_pin || '0000')
      } catch (e) {}
      if (supabase) {
        supabase.from('members').upsert([updated], { onConflict: 'code' }).then()
      }
      setKakaoPendingUser(null)
      setKakaoPhoneInput('')
      playSingingBowlSound()
      showToast(`🙏 성불하세요, ${existing.name} 불자님! 기존 소원사 계정과 카카오톡이 연동되었습니다.`)
      setActiveTab('home')
      return
    }

    // 2) 신규 회원인 경우: 전화번호 뒤 8자리 아이디 + 초기비번 0000으로 즉시 생성!
    const newMember = {
      code: rawCode8,
      phone: formatPhone11(kakaoPhoneInput),
      password_pin: '0000', // 대표님 지정: 초기 비밀번호 0000 고정
      name: nickname || '소원사 불자',
      dharma_name: '',
      birth_date: '',
      lunar_solar: 'solar',
      address: '',
      family_memo: '카카오톡 원클릭 가입 불자',
      role: 'believer',
      parent_code: referralCode || '33065540',
      bank_name: '',
      bank_account: '',
      account_holder: '',
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: { kakao_id: kakaoId, profile_image: profileImg, is_kakao_user: true },
      created_at: new Date().toISOString(),
    }

    setMembers((prev) => [newMember, ...prev])
    setCurrentUserCode(newMember.code)
    try {
      localStorage.setItem('sowonpray_remember_login', 'true')
      localStorage.setItem('sowonpray_saved_login_id', newMember.phone)
      localStorage.setItem('sowonpray_saved_login_pw', '0000')
    } catch (e) {}
    if (supabase) {
      supabase.from('members').upsert([newMember], { onConflict: 'code' }).then()
    }
    setKakaoPendingUser(null)
    setKakaoPhoneInput('')
    playSingingBowlSound()
    showToast(`🎉 환영합니다, ${newMember.name} 불자님! 전화번호 계정(초기비번 0000)이 생성되어 자동 로그인되었습니다.`)
    setActiveTab('home')
  }

  // 발원문 접수일시 친화적 포맷팅 함수
  const formatPrayerDate = (dateStr) => {
    if (!dateStr) return '최근'
    if (dateStr === '방금 전') return '방금 전'
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return dateStr
      const diffMs = Date.now() - d.getTime()
      const diffMin = Math.floor(diffMs / 60000)
      if (diffMin < 2) return '방금 전'
      if (diffMin < 60) return `${diffMin}분 전`
      const diffHours = Math.floor(diffMin / 60)
      if (diffHours < 24) return `${diffHours}시간 전`
      return `${d.getMonth() + 1}월 ${d.getDate()}일`
    } catch (e) {
      return dateStr
    }
  }

  // 상태 변경 시 로컬스토리지 자동 동기화
  useEffect(() => {
    localStorage.setItem('sowonpray_members_v10', JSON.stringify(members))
  }, [members])

  useEffect(() => {
    localStorage.setItem('sowonpray_prayers_v5', JSON.stringify(prayers))
  }, [prayers])

  useEffect(() => {
    localStorage.setItem('sowonpray_settlements_v3', JSON.stringify(settlements))
  }, [settlements])

  useEffect(() => {
    localStorage.setItem('sowonpray_visits_v3', JSON.stringify(visits))
  }, [visits])

  useEffect(() => {
    localStorage.setItem('sowonpray_notices_v1', JSON.stringify(notices))
  }, [notices])

  // 공지사항 롤링 타이머 (5초마다 다음 공지 순환)
  useEffect(() => {
    if (!notices || notices.length <= 1) return
    const timer = setInterval(() => {
      setActiveNoticeIdx((prev) => (prev + 1) % notices.length)
    }, 5500)
    return () => clearInterval(timer)
  }, [notices])

  useEffect(() => {
    localStorage.setItem('sowonpray_rules', JSON.stringify(commissionRules))
  }, [commissionRules])

  useEffect(() => {
    localStorage.setItem('sowonpray_current_user_v3', currentUserCode || '')
  }, [currentUserCode])

  // Supabase 클라우드 실시간 동기화 (전국 스마트폰 & PC 실시간 연동)
  useEffect(() => {
    if (!supabase) return

    async function loadCloudData() {
      try {
        const { data: cloudMembers } = await supabase.from('members').select('*')
        if (cloudMembers && cloudMembers.length > 0) {
          // 회원 정보 동기화
          // 구 양영문(49121083) 및 종무소 가상계정(74200267) 정리
          const toDelete = cloudMembers.filter((m) => m.code === '49121083' || m.code === '74200267')
          if (toDelete.length > 0) {
            try {
              await supabase.from('members').update({ parent_code: '55570267' }).or('parent_code.eq.49121083,parent_code.eq.74200267')
              await supabase.from('members').delete().in('code', ['49121083', '74200267'])
            } catch (err) {
              console.log('Supabase duplicate cleanup note:', err)
            }
          }

          const sanitizedCloud = cloudMembers
            .filter((m) => m.code !== '49121083' && m.code !== '74200267')
            .map((m) => {
              const fixedParent = (m.parent_code === '49121083' || m.parent_code === '74200267' ? '55570267' : m.parent_code)
              return { ...m, parent_code: fixedParent, merit_count: Number(m.merit_count) || 0 }
            })

          const merged = sanitizedCloud
          const seen = new Set()
          const finalMembers = merged
            .map(normalizeMemberHierarchy)
            .filter((m) => {
              if (seen.has(m.code)) return false
              seen.add(m.code)
              return true
            })
          setMembers(finalMembers)
          // 🌟 v2 아키텍처: DB 원장(role / admin_level / display_title)을 프론트엔드 로드 시 절대 강제 덮어쓰지 않습니다.
        }
        const { data: cloudPrayers } = await supabase
          .from('prayers')
          .select('*')
          .order('created_at', { ascending: false })
        if (cloudPrayers && cloudPrayers.length > 0) {
          setPrayers(cloudPrayers)
        }
        const { data: cloudVisits } = await supabase
          .from('visits')
          .select('*')
          .order('created_at', { ascending: false })
        if (cloudVisits && cloudVisits.length > 0) {
          setVisits(cloudVisits)
        }
      } catch (err) {
        console.log('Supabase initial fetch note:', err)
      }
    }

    loadCloudData()

    // 📡 실시간 DB 변경 감지 (신규 소원등, 공덕, 회원 정보 변동 시 전 기기 1초 자동 갱신)
    const channel = supabase
      .channel('realtime-sowonpray-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prayers' }, () => {
        loadCloudData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'visits' }, () => {
        loadCloudData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, () => {
        loadCloudData()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // 오늘의 법문 선택: 공유 링크(?q=숫자) 우선 반영 -> 마지막 읽은 구절 -> 오늘의 날짜 순
  const [quoteIdx, setQuoteIdx] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        const qParam = params.get('q')
        if (qParam !== null) {
          const parsed = parseInt(qParam, 10)
          if (!isNaN(parsed) && parsed >= 0 && parsed < DAILY_QUOTES.length) {
            return parsed
          }
        }
      }
      const saved = localStorage.getItem('sowonpray_last_quote_idx_v1')
      if (saved !== null) {
        const parsed = parseInt(saved, 10)
        if (!isNaN(parsed) && parsed >= 0 && parsed < DAILY_QUOTES.length) {
          return parsed
        }
      }
    } catch (e) {}
    // 저장된 기록이 없을 때는 오늘 날짜(1일~31일) 구절로 매칭
    const todayDate = new Date().getDate()
    return (todayDate - 1) % DAILY_QUOTES.length
  })

  // URL 파라미터로 공유받은 구절 번호(?q=...) 실시간 반영
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const qParam = params.get('q')
    if (qParam !== null) {
      const parsed = parseInt(qParam, 10)
      if (!isNaN(parsed) && parsed >= 0 && parsed < DAILY_QUOTES.length) {
        setQuoteIdx(parsed)
      }
    }
  }, [])

  // 구절이 바뀔 때마다 브라우저에 저장하여 앱을 껐다 켜거나 다른 탭을 갔다 와도 마지막 구절 유지
  useEffect(() => {
    try {
      localStorage.setItem('sowonpray_last_quote_idx_v1', String(quoteIdx))
    } catch (e) {}
  }, [quoteIdx])

  const currentQuote = DAILY_QUOTES[quoteIdx] || DAILY_QUOTES[0]

  // 📿 [사시예불 주기 계산 헬퍼]
  // - 오전 09:00 이전 점등: 당일 오전 10시 사시예불 배정 -> 당일 오전 11:00 회향(미점등 전환)
  // - 오전 09:00 이후 점등: 익일(내일) 오전 10시 사시예불 배정 -> 익일 오전 11:00 회향(미점등 전환)
  const formatLocalDateKey = (dateObj) => {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const d = String(dateObj.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  const computeSasiSchedule = (litTimestamp = Date.now()) => {
    const d = new Date(litTimestamp)
    const isBefore9AM = d.getHours() < 9
    const sasiDate = isBefore9AM
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate())
      : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
    const expireDate = new Date(
      sasiDate.getFullYear(),
      sasiDate.getMonth(),
      sasiDate.getDate(),
      11,
      0,
      0,
      0
    )
    const prevDate = new Date(
      sasiDate.getFullYear(),
      sasiDate.getMonth(),
      sasiDate.getDate() - 1
    )
    const sasiDateKey = formatLocalDateKey(sasiDate)
    const prevSasiDateKey = formatLocalDateKey(prevDate)
    return {
      isBefore9AM,
      sasiDateKey,
      prevSasiDateKey,
      expireAt: expireDate.getTime(),
    }
  }

  const getSasiDisplayInfo = (sasiDateKey) => {
    const todayKey = formatLocalDateKey(new Date())
    const isTodaySasi = sasiDateKey
      ? sasiDateKey === todayKey
      : new Date().getHours() < 9
    return {
      isTodaySasi,
      shortLabel: isTodaySasi ? '오늘 오전 10시 사시예불' : '내일 오전 10시 사시예불',
      detailLabel: isTodaySasi
        ? '오늘 오전 10시 대웅전 사시예불 축원'
        : '내일 오전 10시 대웅전 사시예불 축원',
    }
  }

  // 1일 1소원등 축원 상태 (사시예불 회차 기준 연속 정진 일수 카운트 - 타인 캐시 오염 방지를 위해 1로 초기화 및 기존 공용 키 파기)
  const [lanternStreak, setLanternStreak] = useState(() => {
    try {
      localStorage.removeItem('sowonsa_lantern_streak_v2')
      localStorage.removeItem('sowonsa_lantern_streak')
    } catch (e) {}
    return 1
  })

  const [lanternData, setLanternData] = useState(() => {
    try {
      const saved = localStorage.getItem('sowonsa_7day_lantern')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.expire_at && parsed.expire_at > Date.now()) {
          return parsed
        }
      }
    } catch (e) {
      // ignore
    }
    return null
  })

  // 오늘 사시예불 회향 안내 팝업 확인 완료 플래그 (메모리 Ref로 동시성 및 리렌더링 시 중복 노출 원천 차단)
  const hoehangDismissedRef = useRef(false)

  // 소원등 유효 점등 여부 (보안 및 개인정보 보호: 로그인된 불자 본인의 소원등만 정확히 매칭, 타인 캐시 혼선 차단)
  const isLanternLit = Boolean(
    lanternData &&
    lanternData.expire_at > Date.now() &&
    (!currentUser
      ? !lanternData.member_code
      : ((currentUser.code && lanternData.member_code === currentUser.code) ||
         ((currentUser.phone || '').replace(/[^0-9]/g, '') && (lanternData.believer_phone || '').replace(/[^0-9]/g, '') === (currentUser.phone || '').replace(/[^0-9]/g, '')) ||
         ((currentUser.name || '').trim() && (lanternData.believer_name || '').includes(currentUser.name.trim()))))
  )
  const lanternDaysRemaining = isLanternLit
    ? Math.max(1, Math.ceil((lanternData.expire_at - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0
  const isLanternExpired = Boolean(
    !isLanternLit && (() => {
      try {
        const saved = localStorage.getItem('sowonsa_7day_lantern')
        if (saved) {
          const parsed = JSON.parse(saved)
          return Boolean(parsed.expire_at && parsed.expire_at <= Date.now())
        }
      } catch (e) {}
      return false
    })()
  )

  const [wishName, setWishName] = useState('')
  const [wishTarget, setWishTarget] = useState('')
  const [wishPhone, setWishPhone] = useState('')
  const [wishBirthDate, setWishBirthDate] = useState('')
  const [wishLunarSolar, setWishLunarSolar] = useState('음력')
  const [showBulsaCategorySheet, setShowBulsaCategorySheet] = useState(false)
  const [wishCategory, setWishCategory] = useState('가족건강')
  const [wishText, setWishText] = useState(
    () => PRAYER_CATEGORY_TEMPLATES['가족건강'] || ''
  )
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [latestSubmittedPrayerId, setLatestSubmittedPrayerId] = useState(null)

  // 🪔 불자님의 실제 소원등 접수 장부(prayers) 및 누적 기록 기반 연속 정진 일수(Streak) 및 누적 총 횟수 정밀 연산 (타인 기기 캐시 오염 차단)
  const userLanternStats = useMemo(() => {
    const cleanUserPhone = (currentUser?.phone || wishPhone || '').replace(/[^0-9]/g, '')
    const userCode = currentUser?.code || ''
    const userName = (currentUser?.name || wishName || '').trim()

    // 1) 장부(prayers)에서 해당 불자님의 1일 소원등 목록 엄격 추출
    const my1dPrayers = (prayers || []).filter((p) => {
      if (!p || !p.created_at) return false
      const pCat = p.wish_category || ''
      if (
        pCat.includes('위패') ||
        pCat.includes('생전예수재') ||
        pCat.includes('삼성각') ||
        pCat.includes('기와') ||
        pCat.includes('단청') ||
        pCat.includes('명패') ||
        pCat.includes('인등') ||
        pCat.includes('100일') ||
        pCat.includes('49재') ||
        pCat.includes('천도재') ||
        pCat.includes('공양미') ||
        pCat.includes('반려동물')
      ) {
        return false
      }
      const pPhone = (p.believer_phone || '').replace(/[^0-9]/g, '')
      const pCode = p.member_code || ''
      const pName = (p.believer_name || '').trim()

      if (cleanUserPhone && pPhone) {
        return cleanUserPhone === pPhone
      }
      if (userCode && pCode) {
        return userCode === pCode
      }
      if (userName && pName) {
        return pName === userName || pName.startsWith(userName + ' ') || pName.startsWith(userName + '(')
      }
      return false
    })

    // 2) 고유 사시예불 회차(sasiDateKey) 목록 추출 및 최신순 정렬
    const uniqueSasiDates = [...new Set(my1dPrayers.map((p) => {
      const time = new Date(p.created_at).getTime()
      return isNaN(time) ? '' : computeSasiSchedule(time).sasiDateKey
    }).filter(Boolean))].sort().reverse()

    // 3) 연속 정진 일수 (Streak) 계산: 최신 회차부터 하루씩 연속되는지 검사
    let calculatedStreak = uniqueSasiDates.length > 0 ? 1 : 0
    for (let i = 0; i < uniqueSasiDates.length - 1; i++) {
      const cur = new Date(uniqueSasiDates[i])
      const prev = new Date(uniqueSasiDates[i + 1])
      const diffDays = Math.round((cur - prev) / (1000 * 60 * 60 * 24))
      if (diffDays === 1) {
        calculatedStreak++
      } else {
        break
      }
    }

    // 4) 현재 활성화된 소원등이 본인의 것인지 정확히 확인
    const isMyActiveLantern = Boolean(
      isLanternLit &&
      lanternData &&
      ((userCode && lanternData.member_code === userCode) ||
       (cleanUserPhone && (lanternData.believer_phone || '').replace(/[^0-9]/g, '') === cleanUserPhone) ||
       (userName && (lanternData.believer_name || '').includes(userName)))
    )

    // 🌟 대표님 훈령: 연속 일수(Streak)와 총 점등 횟수는 타인/이전 계정의 캐시 오염을 100% 영구 차단하고,
    // 오직 해당 불자님의 실제 DB 소원등 접수 장부(my1dPrayers)만으로 정직하게 연산한다!
    const streak = calculatedStreak > 0 ? calculatedStreak : (isMyActiveLantern ? 1 : 0)
    const totalCount = my1dPrayers.length > 0 ? my1dPrayers.length : (isMyActiveLantern ? 1 : 0)

    // 본인의 가장 최근 소원등
    const latestMyPrayer = my1dPrayers[0] || (isMyActiveLantern ? lanternData : null)

    return {
      streak,
      totalCount,
      uniqueSasiDates,
      prayersCount: my1dPrayers.length,
      latestCategory: latestMyPrayer?.wish_category || (isMyActiveLantern ? lanternData?.wish_category : null),
      latestWishText: latestMyPrayer?.wish_text || (isMyActiveLantern ? lanternData?.wish_text : null),
      isMyActiveLantern,
    }
  }, [prayers, currentUser, wishPhone, wishName, lanternData, isLanternLit])

  const previewNextStreakCount = (targetSasiDateKey, prevSasiDateKey) => {
    // 🌟 타인의 로컬스토리지 캐시 오염을 배제하고, 오직 본인의 실제 기도 기록(my1dPrayers) 기반으로만 다음 연속 일수 계산
    const dates = userLanternStats?.uniqueSasiDates || []
    if (dates.length === 0) return 1
    if (dates.includes(targetSasiDateKey)) {
      return userLanternStats?.streak || 1
    }
    if (dates.includes(prevSasiDateKey)) {
      return (userLanternStats?.streak || 1) + 1
    }
    return 1
  }

  // [사시예불 축원 명부] 7일 이내 유효 신도 전용 인쇄 모달 상태
  const [showSasiPrintModal, setShowSasiPrintModal] = useState(false)
  // [모바일법당 회원명부] 전체 신도 및 포교위원회 A4 인쇄 모달 상태
  const [showMemberPrintModal, setShowMemberPrintModal] = useState(false)
  // [개인 신도 교적대장(신적부)] 다년간 전체 점등 및 불사 동참 원장 종합 A4 인쇄 모달 상태
  const [showIndividualRecordPrintModal, setShowIndividualRecordPrintModal] = useState(false)
  const [individualRecordTargetMember, setIndividualRecordTargetMember] = useState(null)

  // [사찰 불사 & 위패 봉안 정식 접수] 전용 모달 상태 (신도교적부 검색·선택 기반)
  const [showSettlementModal, setShowSettlementModal] = useState(false)
  const [settlementTargetMember, setSettlementTargetMember] = useState(null)
  const [settlementItemType, setSettlementItemType] = useState('생전예수재 황금빛 위패 (살아계신 분)')
  const [settlementStandardAmount, setSettlementStandardAmount] = useState(2000000)
  const [settlementPaidAmount, setSettlementPaidAmount] = useState(2000000)
  const [settlementAppliedDate, setSettlementAppliedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [settlementPaidDate, setSettlementPaidDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [settlementPaymentMethod, setSettlementPaymentMethod] = useState('계좌이체 (사찰통장)')
  const [settlementPaymentStatus, setSettlementPaymentStatus] = useState('confirmed')
  const [settlementMemo, setSettlementMemo] = useState('')

  // [대웅전 1년 가족 인등 전통 명패] A4 원터치 인쇄 모달 상태
  const [showIndeungNameplateModal, setShowIndeungNameplateModal] = useState(false)
  const [indeungTargetMember, setIndeungTargetMember] = useState(null)
  // [신도교적부 상단 공통 툴바] 현재 활성화/선택된 신도 코드 상태
  const [activeBelieverCode, setActiveBelieverCode] = useState(null)
  // [정산 원장 착오 수정 및 환불/취소 처리] 전용 모달 상태
  const [editingSettlement, setEditingSettlement] = useState(null)
  // [정식 접수 최종 확인 전용 중앙 팝업 모달 상태]
  const [pendingSettlementConfirm, setPendingSettlementConfirm] = useState(null)

  // 개인 신도 교적대장 및 1년 가족인등 인쇄 시 배경 앱(#root) 숨김 및 단 1장 완결 출력 전용 클래스 토글
  useEffect(() => {
    if (showIndividualRecordPrintModal || showIndeungNameplateModal) {
      document.body.classList.add('print-individual-open')
    } else {
      document.body.classList.remove('print-individual-open')
    }
    return () => {
      document.body.classList.remove('print-individual-open')
    }
  }, [showIndividualRecordPrintModal, showIndeungNameplateModal])

  // 📿 [대웅전 부처님 전 사시마지 축원 명부]
  // 정통 사찰 원칙: 상단(부처님단) 길상 축원 3대 종목(1일 무료소원등 · 100일 특별기도 · 1년 가족인등)만 엄격히 선별
  const activeSasiPrayers = useMemo(() => {
    const now = Date.now()

    return (prayers || [])
      .filter((p) => {
        if (!p) return false
        const c = p.wish_category || ''
        // 영단(위패/천도재/49재) 및 단순 시주(공양미/불전시주/기와/단청)는 사시예불 축원 명부에서 제외
        if (c.includes('위패') || c.includes('천도재') || c.includes('49재') || c.includes('기일') || c.includes('예수재')) {
          return false
        }
        if (c.includes('공양미') || c.includes('불전시주') || c.includes('시주') || c.includes('기와') || c.includes('단청')) {
          return false
        }
        return true
      })
      .map((p) => {
        let pTime = now
        if (p.created_at) {
          const parsed = new Date(p.created_at).getTime()
          if (!isNaN(parsed)) pTime = parsed
        }
        const diffMs = Math.max(0, now - pTime)

        let maxDays = 2 // 1일 소원등 (무료) 기본 유효 (접수 당일 및 전일 축원 보장)
        const c = p.wish_category || ''
        const t = p.prayer_type || ''
        if (t === 'indeung_1yr' || c.includes('인등') || p.duration_days === 365) {
          maxDays = 365
        } else if (t === 'prayer_100d' || c.includes('100일') || p.duration_days === 100) {
          maxDays = 100
        } else if (p.duration_days) {
          maxDays = p.duration_days
        }

        const maxMs = maxDays * 24 * 60 * 60 * 1000
        const isActive = diffMs <= maxMs
        const daysLeft = Math.max(1, Math.ceil((maxMs - diffMs) / (1000 * 60 * 60 * 24)))

        return {
          ...p,
          pTime,
          maxDays,
          isActive,
          daysLeft,
        }
      })
      .filter((p) => p.isActive)
      .sort((a, b) => b.pTime - a.pTime)
  }, [prayers])

  // 탭 이동 시 해당 탭에 맞는 기본 종목 자동 세팅 및 정통 예시문 연동
  useEffect(() => {
    const bulsaCats = [
      '공양미·초 시주',
      '1년 가족 인등',
      '100일 특별기도',
      '49재 봉행',
      '조상 천도재',
      '사찰 기일제사',
      '대웅전 공양미/불전시주',
      '대웅전 1년 인등(가족등)',
      '100일 소원성취 특별기도',
      '49재/천도재/기일제사',
      '생전예수재(황금위패)',
      '조상영구위패(흑색)',
      '반려동물 49재·천도재',
      '반려동물 영구 추모 위패',
      '반려동물 무병장수 기도·인등',
      '기타 특별기도 상담',
    ]
    const lanternCats = [
      '가족건강',
      '사업번창',
      '학업/시험합격',
      '마음평안/소원성취',
      '자녀축복/취업성취',
      '액운소멸/무병장수',
    ]
    const allTemplates = Object.values(PRAYER_CATEGORY_TEMPLATES)
    if (activeTab === 'bulsa' && !bulsaCats.includes(wishCategory)) {
      const defaultBulsa = '대웅전 1년 인등(가족등)'
      setWishCategory(defaultBulsa)
      if (!wishText.trim() || allTemplates.includes(wishText.trim())) {
        setWishText(PRAYER_CATEGORY_TEMPLATES[defaultBulsa] || '')
      }
    } else if (activeTab === 'lantern' && !lanternCats.includes(wishCategory)) {
      const defaultLantern = '가족건강'
      setWishCategory(defaultLantern)
      if (!wishText.trim() || allTemplates.includes(wishText.trim())) {
        setWishText(PRAYER_CATEGORY_TEMPLATES[defaultLantern] || '')
      }
    }
  }, [activeTab])

  // 신행홈 상단 히어로 배너 7초 자동 슬라이드 (홈 탭일 때만 여유롭게 동작)
  useEffect(() => {
    if (activeTab !== 'home') return
    const timer = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 7000)
    return () => clearInterval(timer)
  }, [activeTab])

  // 도량 방문 & 차담·사찰 공양(식사) 사전 예약 폼 상태 (첫 화면 부담을 줄이기 위해 기본 접힘)
  const [showVisitForm, setShowVisitForm] = useState(false)
  const [visitDate, setVisitDate] = useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const date = String(now.getDate()).padStart(2, '0')
    return `${year}-${month}-${date}`
  })
  const [visitTime, setVisitTime] = useState('오전 11:30 (점심공양)')
  const [visitHeadcount, setVisitHeadcount] = useState(2)
  const [visitPurpose, setVisitPurpose] = useState('따뜻한 차 & 사찰 공양(식사) 대접 예약')
  const [visitMemo, setVisitMemo] = useState('')
  const [showVisitSuccessModal, setShowVisitSuccessModal] = useState(false)
  // 대웅전 참배 탭 전환 헬퍼 (기존 모달 호출과 100% 호환)
  const setShowSanctuaryModal = (show) => {
    if (show) {
      if (playSingingBowlSound) playSingingBowlSound()
      setActiveTab('sanctuary')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
  const pendingVisitDraftRef = useRef(null)

  // 로그인 계정이 바뀔 때마다 소원등 신청자 이름·연락처 및 내 정보 수정 폼 자동 세팅
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    password_pin: '',
    dharma_name: '',
    birth_date: '',
    lunar_solar: '음력',
    address: '',
    family_memo: '',
    bank_name: '',
    bank_account: '',
    account_holder: '',
  })

  // 포교사 전산 및 관리자 뷰 모드 ('tree': MetaFastest 스타일 조직도 트리 / 'list': 목록형)
  const [agentViewMode, setAgentViewMode] = useState('tree')
  const [adminMemberViewMode, setAdminMemberViewMode] = useState('tree')
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false)
  const [isOrgTreeOpen, setIsOrgTreeOpen] = useState(false)
  const [isAgentPrayerListExpanded, setIsAgentPrayerListExpanded] = useState(false)
  const [isAgentVisitListExpanded, setIsAgentVisitListExpanded] = useState(false)
  const [agentPrayerSearchQuery, setAgentPrayerSearchQuery] = useState('')

  // [전산 고도화] 10만 신도 대비 초고속 검색 & 등급 필터 & 정렬 & 상세 모달
  const [adminMemberSearchQuery, setAdminMemberSearchQuery] = useState('')
  const [adminMemberRoleFilter, setAdminMemberRoleFilter] = useState('all') // 'all' | 'agent' | 'committee_member' | 'believer' | 'admin'
  const [adminMemberSort, setAdminMemberSort] = useState('latest') // 'latest' | 'name' | 'merit'
  const [selectedMemberDetail, setSelectedMemberDetail] = useState(null)
  const [lanternTargetMember, setLanternTargetMember] = useState(null)
  const [adminLanternType, setAdminLanternType] = useState('lantern_1d') // 'lantern_1d' | 'prayer_100d' | 'indeung_1yr'
  const [adminLanternCategory, setAdminLanternCategory] = useState('가족건강')
  const [adminLanternWish, setAdminLanternWish] = useState('')
  const [adminLanternPaid, setAdminLanternPaid] = useState(true)

  // [전산 고도화] 사시예불 축원 명부 기도 유형 탭 ('all': 전체 | 'lantern': 1일 소원등 | 'prayer_100d': 100일 특별기도 | 'indeung_1yr': 1년 인등 명패)
  const [sasiPrayerTypeTab, setSasiPrayerTypeTab] = useState('all')
  const [sasiCategoryFilter, setSasiCategoryFilter] = useState('all')
  const [sasiSearchQuery, setSasiSearchQuery] = useState('')
  const [sasiPrayedCheckedIds, setSasiPrayedCheckedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('sowonpray_sasi_checked_ids')
      return saved ? new Set(JSON.parse(saved)) : new Set()
    } catch {
      return new Set()
    }
  })

  // [전산 고도화] 위패 봉안 및 수당 정산망 상태 필터 & 포교사 필터
  const [settlementStatusFilter, setSettlementStatusFilter] = useState('all') // 'all' | 'confirmed' | 'settled'
  const [settlementAgentFilter, setSettlementAgentFilter] = useState('all')

  // 사시예불 축원 체크 로컬 저장
  const toggleSasiPrayedCheck = (id) => {
    setSasiPrayedCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem('sowonpray_sasi_checked_ids', JSON.stringify([...next]))
      } catch {}
      return next
    })
  }

  // 사시예불 축원 명부 필터링 (기도유형 + 분야 + 검색어)
  const filteredSasiPrayers = useMemo(() => {
    let list = activeSasiPrayers || []
    if (sasiPrayerTypeTab !== 'all') {
      if (sasiPrayerTypeTab === 'indeung_1yr') {
        list = list.filter((p) => p.prayer_type === 'indeung_1yr' || p.wish_category?.includes('인등'))
      } else if (sasiPrayerTypeTab === 'prayer_100d') {
        list = list.filter((p) => p.prayer_type === 'prayer_100d' || p.wish_category?.includes('100일'))
      } else if (sasiPrayerTypeTab === 'lantern' || sasiPrayerTypeTab === 'lantern_1d') {
        list = list.filter((p) => {
          if (p.prayer_type === 'lantern_1d' || p.prayer_type === 'lantern') return true;
          if (p.duration_days === 1 || p.duration_days === 7) return true;
          const c = p.wish_category || '';
          return !c.includes('100일') && !c.includes('인등') && !c.includes('위패') && !c.includes('재') && !c.includes('불사') && !c.includes('공양미');
        });
      }
    }
    if (sasiCategoryFilter !== 'all') {
      list = list.filter((p) => p.wish_category === sasiCategoryFilter)
    }
    if (sasiSearchQuery.trim()) {
      const q = sasiSearchQuery.trim().toLowerCase()
      list = list.filter((p) => {
        const nameMatch = p.believer_name?.toLowerCase().includes(q)
        const textMatch = p.wish_text?.toLowerCase().includes(q)
        const catMatch = p.wish_category?.toLowerCase().includes(q)
        return nameMatch || textMatch || catMatch
      })
    }
    return list
  }, [activeSasiPrayers, sasiPrayerTypeTab, sasiCategoryFilter, sasiSearchQuery])

  // 🪷 신도별 최근 기도/불사 접수 현황, 접수일자, 입금일자, 보시금 처리 상태 및 실시간 소원등 점등 상태 산출
  const getMemberPrayerAndPaymentInfo = (m) => {
    if (!m) {
      return {
        prayerTitle: '-',
        prayerTypeBadge: '-',
        prayerBadgeColor: '',
        paymentStatus: 'settled',
        paymentAmount: 0,
        appliedDate: '2026.10.22',
        paidDate: '2026.10.22',
        isLanternActive: false,
        daysLeft: 0,
        lanternStatusText: '소등 (등 미점등)',
        lanternTypeBadge: '소등',
      }
    }

    // 1. prayers 배열에서 매칭
    const memberPrayers = (prayers || []).filter(
      (p) =>
        p.member_code === m.code ||
        (m.phone && p.believer_phone && p.believer_phone.replace(/[^0-9]/g, '') === m.phone.replace(/[^0-9]/g, '')) ||
        (p.believer_name && p.believer_name.includes(m.name))
    )

    // 2. settlements(위패/불사) 배열에서 매칭
    const memberSettlements = (settlements || []).filter(
      (s) => s.believer_name && s.believer_name.includes(m.name)
    )

    const latestSettlement = memberSettlements[0]
    const latestPrayer = memberPrayers[0]

    let prayerTitle = '기도·불사 접수 대기'
    let prayerTypeBadge = '미접수'
    let prayerBadgeColor = 'bg-stone-100 text-stone-600 border-stone-200'
    let paymentAmount = 0
    let paymentStatus = m.extra_data?.payment_status || 'settled'
    let lanternDurationDays = 0 // 🪔 순수 소원등/인등 점등 유효일수 (위패·천도재 불사는 점등 아님)

    if (latestSettlement) {
      prayerTitle = latestSettlement.item_name
      prayerTypeBadge = '불사 봉안'
      prayerBadgeColor = 'bg-purple-100 text-purple-900 border-purple-300'
      paymentAmount = latestSettlement.total_amount || 2000000
      paymentStatus = latestSettlement.payment_status === 'pending' ? 'pending' : 'settled'
      // 위패/불사는 등이 아니므로, 별도 소원등(latestPrayer) 접수 이력이 있을 때만 점등 기간 부여
      if (latestPrayer) {
        const lpTitle = latestPrayer.wish_category || latestPrayer.prayer_type || ''
        if (lpTitle.includes('인등')) lanternDurationDays = latestPrayer.duration_days || 365
        else if (lpTitle.includes('100일')) lanternDurationDays = latestPrayer.duration_days || 100
        else lanternDurationDays = latestPrayer.duration_days || 7
      }
    } else if (latestPrayer) {
      prayerTitle = latestPrayer.wish_category || latestPrayer.prayer_type || '대웅전 소원기도'
      if (prayerTitle.includes('인등')) {
        prayerTypeBadge = '1년 인등'
        prayerBadgeColor = 'bg-amber-100 text-amber-900 border-amber-300'
        paymentAmount = 100000
        lanternDurationDays = latestPrayer.duration_days || 365
      } else if (prayerTitle.includes('100일')) {
        prayerTypeBadge = '100일 특별기도'
        prayerBadgeColor = 'bg-blue-100 text-blue-900 border-blue-300'
        paymentAmount = 100000
        lanternDurationDays = latestPrayer.duration_days || 100
      } else if (prayerTitle.includes('1일') || prayerTitle.includes('소원등')) {
        prayerTypeBadge = '1일 소원등'
        prayerBadgeColor = 'bg-emerald-100 text-emerald-900 border-emerald-300'
        paymentAmount = 0
        paymentStatus = 'settled'
        lanternDurationDays = latestPrayer.duration_days || 7
      } else {
        prayerTypeBadge = '대웅전 기도'
        prayerBadgeColor = 'bg-amber-100 text-amber-900 border-amber-300'
        paymentAmount = 30000
        lanternDurationDays = latestPrayer.duration_days || 30
      }
    } else {
      // 신도 공덕 기준 추정 매핑
      if ((m.merit_count || 0) >= 30) {
        prayerTitle = '대웅전 1년 인등(가족등) 정진'
        prayerTypeBadge = '1년 인등'
        prayerBadgeColor = 'bg-amber-100 text-amber-900 border-amber-300'
        paymentAmount = 100000
        lanternDurationDays = 365
      } else if ((m.merit_count || 0) >= 10) {
        prayerTitle = '100일 소원성취 특별기도 정진'
        prayerTypeBadge = '100일 특별기도'
        prayerBadgeColor = 'bg-blue-100 text-blue-900 border-blue-300'
        paymentAmount = 100000
        lanternDurationDays = 100
      } else if ((m.merit_count || 0) > 0) {
        prayerTitle = '대웅전 일일 소원등 축원 (무료)'
        prayerTypeBadge = '1일 소원등'
        prayerBadgeColor = 'bg-emerald-100 text-emerald-900 border-emerald-300'
        paymentAmount = 0
        paymentStatus = 'settled'
        lanternDurationDays = 7
      }
    }

    if (m.extra_data?.payment_status) {
      paymentStatus = m.extra_data.payment_status
    }

    // 📅 접수날짜 산출 (YYYY.MM.DD)
    const rawApplied = latestPrayer?.created_at || latestSettlement?.created_at || m.created_at || ''
    const appliedDate = rawApplied ? rawApplied.slice(0, 10).replace(/-/g, '.') : '2026.10.22'

    // 💳 입금날짜 산출 (완납 시 YYYY.MM.DD, 미납 시 '입금대기중')
    let paidDate = '미납 (입금대기)'
    if (paymentStatus === 'settled') {
      const rawPaid = m.extra_data?.payment_date || latestSettlement?.created_at || latestPrayer?.created_at || m.created_at || ''
      paidDate = rawPaid ? rawPaid.slice(0, 10).replace(/-/g, '.') : appliedDate
    }

    // 🪷 신도의 부처님 전 축원 발원문 및 기원 분야 산출
    let wishCategory = '가족건강'
    let wishText = '지극정성으로 가내 평안과 소원성취를 발원합니다.'

    if (latestPrayer?.wish_text) {
      wishText = latestPrayer.wish_text
      wishCategory = latestPrayer.wish_category || '가족건강'
    } else if (m.extra_data?.recent_wish_text) {
      wishText = m.extra_data.recent_wish_text
      wishCategory = m.extra_data.recent_wish_category || '가족건강'
    } else if (latestSettlement) {
      wishCategory = '불사공덕'
      wishText = `${latestSettlement.item_name} 불사 동참 공덕으로 온 가족 무병장수와 가내 평안을 발원합니다.`
    } else if (m.extra_data?.recent_prayer_title && PRAYER_CATEGORY_TEMPLATES[m.extra_data.recent_prayer_title]) {
      wishCategory = m.extra_data.recent_prayer_title
      wishText = PRAYER_CATEGORY_TEMPLATES[m.extra_data.recent_prayer_title]
    } else if ((m.merit_count || 0) >= 30) {
      wishCategory = '가족건강'
      wishText = '대웅전 1년 인등 불사 공덕으로 온 가족 무병장수와 만사형통을 지극정성 발원합니다.'
    } else if ((m.merit_count || 0) >= 10) {
      wishCategory = '소원성취'
      wishText = '100일 특별기도 정진으로 뜻하는 바 소원성취와 사업번창을 지극정성 발원합니다.'
    } else if ((m.merit_count || 0) > 0) {
      wishCategory = '일일발원'
      wishText = '부처님 전 일일 소원등을 밝혀 가내 두루 평안하고 액난 소멸을 발원합니다.'
    }

    // 🔥 3대 소원등(1일등, 100일등, 1년등) 각각의 실시간 점등/소등 상태 및 잔여일수 산출
    const now = Date.now()

    // 1) 1일 소원등 (기본 유효기간 7일)
    const p1d = memberPrayers.find(
      (p) => p.prayer_type === 'lantern_1d' || p.wish_category?.includes('1일') || p.wish_category?.includes('소원등')
    )
    let active1d = false
    let daysLeft1d = 0
    if (m.extra_data?.lantern_type?.includes('1일') && m.extra_data?.lantern_active_until) {
      const until = new Date(m.extra_data.lantern_active_until).getTime()
      if (until > now) {
        active1d = true
        daysLeft1d = Math.max(1, Math.ceil((until - now) / 86400000))
      }
    } else if (p1d) {
      const start = new Date(p1d.created_at || m.created_at || '2026-10-22').getTime()
      const end = start + (p1d.duration_days || 7) * 86400000
      if (end > now) {
        active1d = true
        daysLeft1d = Math.max(1, Math.ceil((end - now) / 86400000))
      }
    }

    // 2) 100일 특별기도 (100일 - 최초 입재 등록일시 기준 D-Day 지속 유지)
    const p100dPrayers = memberPrayers
      .filter((p) => (p.prayer_type === 'prayer_100d' || p.wish_category?.includes('100일')) && p.status !== 'consulting')
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    const p100d = p100dPrayers[0] || memberPrayers.find((p) => p.prayer_type === 'prayer_100d' || p.wish_category?.includes('100일'))
    let active100d = false
    let daysLeft100d = 0
    // 📿 [대표님 훈령] 1년 인등(365일) 및 100일 특별기도 D-Day 계산:
    // 시간 단위로 복잡하게 계산할 필요 없이, [등록한 달력 날짜]로부터 [오늘 달력 날짜]까지 며칠 지났는지만 명쾌하게 차감!
    const calculateCalendarDaysLeft = (createdAt, totalDays) => {
      if (!createdAt) return totalDays
      const startD = new Date(createdAt)
      if (isNaN(startD.getTime())) return totalDays
      const nowD = new Date()
      const startDay = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate()).getTime()
      const todayDay = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime()
      const elapsedDays = Math.max(0, Math.floor((todayDay - startDay) / (1000 * 60 * 60 * 24)))
      return Math.max(1, totalDays - elapsedDays)
    }

    if (m.extra_data?.lantern_type?.includes('100일') && m.extra_data?.lantern_active_until) {
      const until = new Date(m.extra_data.lantern_active_until).getTime()
      if (until > now) {
        active100d = true
        daysLeft100d = Math.max(1, Math.ceil((until - now) / 86400000))
      }
    } else if (p100d) {
      const daysLeft = calculateCalendarDaysLeft(p100d.created_at || m.created_at, p100d.duration_days || 100)
      if (daysLeft > 0) {
        active100d = true
        daysLeft100d = daysLeft
      }
    }

    // 3) 대웅전 1년 인등 (365일 - 최초 정식 입재일시 기준 D-Day 연속 유지)
    const indeungPrayers = memberPrayers
      .filter((p) => (p.prayer_type === 'indeung_1yr' || p.wish_category?.includes('인등')) && p.status !== 'consulting')
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    const p1yr = indeungPrayers[0] || memberPrayers.find(
      (p) => p.prayer_type === 'indeung_1yr' || p.wish_category?.includes('인등')
    )
    let active1yr = false
    let daysLeft1yr = 0
    if (m.extra_data?.lantern_type?.includes('인등') && m.extra_data?.lantern_active_until) {
      const until = new Date(m.extra_data.lantern_active_until).getTime()
      if (until > now) {
        active1yr = true
        daysLeft1yr = Math.max(1, Math.ceil((until - now) / 86400000))
      }
    } else if (p1yr) {
      const daysLeft = calculateCalendarDaysLeft(p1yr.created_at || m.created_at, p1yr.duration_days || 365)
      if (daysLeft > 0) {
        active1yr = true
        daysLeft1yr = daysLeft
      }
    }

    const lanterns = [
      { id: 'lantern_1d', label: '1일등', fullName: '1일 소원등 (무료)', active: active1d, daysLeft: daysLeft1d },
      { id: 'prayer_100d', label: '100일등', fullName: '100일 특별기도', active: active100d, daysLeft: daysLeft100d },
      { id: 'indeung_1yr', label: '1년등', fullName: '대웅전 1년 인등', active: active1yr, daysLeft: daysLeft1yr },
    ]

    const activeLanterns = lanterns.filter((l) => l.active)
    const isLanternActive = activeLanterns.length > 0

    // 🪔 제일 긴 등 우선순위 산출: 1년등(365일) > 100일등(100일) > 1일등(1일)
    const longestActiveLantern =
      lanterns.find((l) => l.id === 'indeung_1yr' && l.active) ||
      lanterns.find((l) => l.id === 'prayer_100d' && l.active) ||
      lanterns.find((l) => l.id === 'lantern_1d' && l.active) ||
      null

    const daysLeft = longestActiveLantern?.daysLeft || 0
    const lanternStatusText = isLanternActive
      ? `점등중 (${activeLanterns.map((l) => (l.id === 'lantern_1d' ? `${l.label} (점등)` : `${l.label} D-${l.daysLeft}`)).join(', ')})`
      : '소등 (등 미점등)'

    return {
      prayerTitle,
      prayerTypeBadge,
      prayerBadgeColor,
      paymentStatus,
      paymentAmount: typeof paymentAmount === 'number' ? paymentAmount : 100000,
      appliedDate,
      paidDate,
      isLanternActive,
      daysLeft,
      lanternStatusText,
      lanternTypeBadge: prayerTypeBadge !== '미접수' ? prayerTypeBadge : '소등',
      lanterns,
      activeLanterns,
      longestActiveLantern,
      wishCategory,
      wishText,
    }
  }

  // 10만 신도 대비 통합 검색 & 필터링 & 정렬
  const filteredAdminMembers = useMemo(() => {
    let list = members || []
    if (adminMemberRoleFilter !== 'all') {
      if (adminMemberRoleFilter === 'lantern_active') {
        list = list.filter((m) => getMemberPrayerAndPaymentInfo(m).isLanternActive)
      } else if (adminMemberRoleFilter === 'lantern_off') {
        list = list.filter((m) => !getMemberPrayerAndPaymentInfo(m).isLanternActive)
      } else if (adminMemberRoleFilter === 'admin') {
        list = list.filter((m) => m.role === 'temple_admin' || m.role === 'master')
      } else {
        list = list.filter((m) => m.role === adminMemberRoleFilter)
      }
    }
    if (adminMemberSearchQuery.trim()) {
      const q = adminMemberSearchQuery.trim().toLowerCase()
      const rawNum = q.replace(/[^0-9]/g, '')
      list = list.filter((m) => {
        const nameMatch = m.name?.toLowerCase().includes(q)
        const dharmaMatch = m.dharma_name?.toLowerCase().includes(q)
        const phoneMatch = Boolean(rawNum && rawNum.length >= 2 && m.phone?.replace(/[^0-9]/g, '').includes(rawNum))
        const codeMatch = Boolean(rawNum && rawNum.length >= 4 && m.code?.includes(rawNum))
        const addrMatch = m.address?.toLowerCase().includes(q)
        // 양방향 가족 사주 검색: 남편(세주), 배우자, 자녀 이름 또는 법명으로 검색해도 대표 신도 즉시 호출
        const familyMatched = (m.family_members || []).find(
          (f) =>
            f.name?.toLowerCase().includes(q) ||
            f.dharma_name?.toLowerCase().includes(q) ||
            f.relation?.toLowerCase().includes(q)
        )
        if (familyMatched) {
          m._matchedFamily = familyMatched
        } else {
          delete m._matchedFamily
        }
        return nameMatch || dharmaMatch || phoneMatch || codeMatch || addrMatch || Boolean(familyMatched)
      })
    }
    return [...list].sort((a, b) => {
      if (adminMemberSearchQuery.trim()) {
        const q = adminMemberSearchQuery.trim().toLowerCase()
        const cleanName = (n) => (n || '').replace(/\[.*?\]\s*/g, '').trim().toLowerCase()
        const aExact = cleanName(a.name) === q
        const bExact = cleanName(b.name) === q
        if (aExact && !bExact) return -1
        if (!aExact && bExact) return 1
        const aName = a.name?.toLowerCase().includes(q)
        const bName = b.name?.toLowerCase().includes(q)
        if (aName && !bName) return -1
        if (!aName && bName) return 1
      }
      if (adminMemberSort === 'name') return (a.name || '').localeCompare(b.name || '', 'ko')
      if (adminMemberSort === 'merit') return (b.merit_count || 0) - (a.merit_count || 0)
      return 0
    })
  }, [members, adminMemberRoleFilter, adminMemberSearchQuery, adminMemberSort])

  // [신도교적부 상단 공통 툴바] 현재 선택/조작 대상 신도 (클릭 선택 신도 -> 첫 검색 결과 -> 첫 신도 자동 지정)
  const currentActiveBeliever = useMemo(() => {
    if (activeBelieverCode) {
      const found = (members || []).find((m) => m.code === activeBelieverCode)
      if (found) return found
    }
    if (filteredAdminMembers && filteredAdminMembers.length > 0) {
      return filteredAdminMembers[0]
    }
    return (members && members[0]) || null
  }, [activeBelieverCode, members, filteredAdminMembers])

  // [모바일법당 회원명부 A4 인쇄] 필터 및 검색
  const [memberPrintRoleFilter, setMemberPrintRoleFilter] = useState('all')
  const [memberPrintSearchQuery, setMemberPrintSearchQuery] = useState('')

  // 💰 종무소 원터치 보시금 입금 상태(입금완료 <-> 입금대기) 및 입금일자 동기화 토글 처리
  const handleTogglePaymentStatus = async (memberCode) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.code === memberCode) {
          const currentStatus = m.extra_data?.payment_status || 'settled'
          const nextStatus = currentStatus === 'settled' ? 'pending' : 'settled'
          const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.')
          const updated = {
            ...m,
            extra_data: {
              ...(m.extra_data || {}),
              payment_status: nextStatus,
              payment_date: nextStatus === 'settled' ? todayStr : '',
              payment_updated_at: new Date().toISOString(),
            },
          }
          if (supabase) {
            supabase
              .from('members')
              .update({ extra_data: updated.extra_data })
              .eq('code', memberCode)
              .then()
          }
          showToast(
            nextStatus === 'settled'
              ? `✅ [${m.name}] 신도님의 보시금 입금이 [완납 처리 (${todayStr})]되었습니다.`
              : `⏳ [${m.name}] 신도님의 상태가 [입금 대기]로 변경되었습니다.`
          )
          return updated
        }
        return m
      })
    )
  }

  // 🪔 [종무행정 소원등 즉시 밝히기 처리 함수]
  const handleAdminLightLantern = async () => {
    if (!lanternTargetMember) return
    playMoktakSound()

    const typeConfig = {
      lantern_1d: { name: '1일 소원등', duration: 1, amount: 0, badge: '1일 소원등 (무료)' },
      prayer_100d: { name: '100일 특별기도', duration: 100, amount: 100000, badge: '100일 특별기도' },
      indeung_1yr: { name: '대웅전 1년 인등(가족등)', duration: 365, amount: 100000, badge: '1년 인등' },
    }[adminLanternType] || { name: '1일 소원등', duration: 1, amount: 0, badge: '1일 소원등 (무료)' }

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.')
    const newPrayer = {
      id: 'p-' + Date.now(),
      temple_id: DEFAULT_TEMPLE_ID,
      member_code: lanternTargetMember.code,
      believer_name: `${lanternTargetMember.name}${lanternTargetMember.dharma_name ? ` (${lanternTargetMember.dharma_name})` : ''}`,
      believer_phone: lanternTargetMember.phone,
      agent_code: lanternTargetMember.parent_code || '55570267',
      wish_category: typeConfig.name,
      prayer_type: adminLanternType,
      duration_days: typeConfig.duration,
      family_members_count: lanternTargetMember.family_members?.length || 1,
      wish_text: adminLanternWish.trim() || PRAYER_CATEGORY_TEMPLATES[adminLanternCategory] || '지극정성으로 가내 평안과 소원성취를 발원합니다.',
      status: 'prayed',
      prayed_at: '종무소 대웅전 소원등 접수 (사시예불 축원 연동)',
      created_at: new Date().toISOString().replace('T', ' ').slice(0, 16),
    }

    setPrayers((prev) => [newPrayer, ...prev])
    if (supabase) {
      supabase.from('prayers').insert([newPrayer]).then()
    }

    // 신도 공덕수, 소원등 점등 상태 및 입금상태 실시간 업데이트
    const durationDays = typeConfig.duration === 1 ? 7 : typeConfig.duration
    const untilDate = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString()

    setMembers((prev) =>
      prev.map((m) => {
        if (m.code === lanternTargetMember.code) {
          const updated = {
            ...m,
            merit_count: (m.merit_count || 0) + 1,
            extra_data: {
              ...(m.extra_data || {}),
              payment_status: typeConfig.amount === 0 ? 'settled' : adminLanternPaid ? 'settled' : 'pending',
              payment_date: typeConfig.amount === 0 ? todayStr : adminLanternPaid ? todayStr : '',
              recent_prayer_title: typeConfig.name,
              recent_prayer_date: todayStr,
              lantern_active_until: untilDate,
              lantern_lighted_at: new Date().toISOString(),
              lantern_type: typeConfig.name,
              recent_wish_text: newPrayer.wish_text,
              recent_wish_category: adminLanternCategory,
              payment_updated_at: new Date().toISOString(),
            },
          }
          if (supabase) {
            supabase
              .from('members')
              .update({
                merit_count: updated.merit_count,
                extra_data: updated.extra_data,
              })
              .eq('code', m.code)
              .then()
          }
          return updated
        }
        return m
      })
    )

    showToast(`🪔 [${lanternTargetMember.name}] 불자님의 [${typeConfig.name}]이 대웅전에 정성껏 밝혀졌습니다!`)
    setLanternTargetMember(null)
  }

  // 🪷 [종무행정 대웅전 소원등 켜기 접수 모달]
  const renderLanternModal = () => {
    if (!lanternTargetMember) return null
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in zoom-in-95 duration-150">
        <div className="bg-[#FAF8F5] text-[#231F1C] w-full max-w-lg rounded-3xl p-5 sm:p-7 shadow-2xl border-2 border-[#C59B27] space-y-4 my-auto">
          <div className="flex items-center justify-between pb-2 border-b border-[#E6DEC8]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#1B1815] text-[#F5D061] flex items-center justify-center font-bold text-sm shadow">
                🪔
              </div>
              <div>
                <h3 className="font-serif-kr font-bold text-base text-[#1B1815]">
                  대웅전 소원등(인등) 정식 접수
                </h3>
                <p className="text-[11px] text-[#8C8071]">
                  {lanternTargetMember.name} {lanternTargetMember.dharma_name ? `(${lanternTargetMember.dharma_name})` : ''} 불자님 (대웅전 사시예불 축원 연동)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLanternTargetMember(null)}
              className="p-1.5 rounded-xl bg-white border border-[#DDD4C4] text-[#7A6E5E] hover:text-[#1B1815] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* 소원등 종류 선택 */}
            <div>
              <label className="text-[11px] font-bold text-[#554E45] block mb-1">소원등 종류 선택</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'lantern_1d', label: '1일 소원등', price: '무료 (0원)' },
                  { id: 'prayer_100d', label: '100일 특별기도', price: '맞춤상담' },
                  { id: 'indeung_1yr', label: '1년 인등(가족등)', price: '맞춤상담' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdminLanternType(t.id)}
                    className={`p-2.5 rounded-2xl text-center border transition ${
                      adminLanternType === t.id
                        ? 'bg-[#1B1815] text-[#F5D061] border-[#1B1815] font-bold shadow-md'
                        : 'bg-white text-[#555555] border-[#DDD4C4] hover:bg-[#FAF3DF]'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{t.label}</div>
                    <div className={`text-[10px] mt-0.5 ${t.id === 'lantern_1d' ? 'text-emerald-600 font-bold' : 'text-[#A69B8D]'}`}>
                      {t.price}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 소원 카테고리 6대 분야 */}
            <div>
              <label className="text-[11px] font-bold text-[#554E45] block mb-1">소원 기원 분야 (6대 발원)</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  '가족건강',
                  '사업번창',
                  '학업/시험합격',
                  '마음평안/소원성취',
                  '자녀축복/취업성취',
                  '액운소멸/무병장수',
                ].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setAdminLanternCategory(cat)
                      setAdminLanternWish(PRAYER_CATEGORY_TEMPLATES[cat] || '')
                    }}
                    className={`py-2 px-1.5 rounded-xl text-center text-[11px] border transition ${
                      adminLanternCategory === cat
                        ? 'bg-[#FAF3DF] text-[#7A5B0B] border-[#E8D4A2] font-bold shadow-xs'
                        : 'bg-white text-[#666666] border-[#DDD4C4] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* 부처님 전 발원문 */}
            <div>
              <label className="text-[11px] font-bold text-[#554E45] block mb-1">부처님 전 축원 발원문</label>
              <textarea
                rows={3}
                value={adminLanternWish}
                onChange={(e) => setAdminLanternWish(e.target.value)}
                className="w-full p-3 rounded-2xl bg-white border border-[#DDD4C4] text-xs text-[#222222] focus:outline-none focus:border-[#C59B27] shadow-inner"
                placeholder="간절한 소원과 축원 내용을 작성하세요."
              />
            </div>

            {/* 보시금 납부 여부 */}
            {adminLanternType === 'lantern_1d' ? (
              <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-950 font-bold text-[11.5px]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>1일 소원등은 매일 <strong>전액 무료(0원)</strong>로 밝혀집니다.</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-950 font-black">
                  무료 발원
                </span>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-white border border-[#E6DEC8] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[11px] text-[#554E45] block">보시금 납부 상태</span>
                  <span className="text-[10px] text-[#8C8071]">사찰 정성 축원 봉안 (맞춤상담)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdminLanternPaid(true)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                      adminLanternPaid
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'bg-[#FAF8F5] text-[#888888] border border-[#DDD4C4]'
                    }`}
                  >
                    입금완료 ✅
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminLanternPaid(false)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                      !adminLanternPaid
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-[#FAF8F5] text-[#888888] border border-[#DDD4C4]'
                    }`}
                  >
                    입금대기 ⏳
                  </button>
                </div>
              </div>
            )}

            {/* 점등 버튼 */}
            <button
              type="button"
              onClick={handleAdminLightLantern}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#8A6510] text-[#1B1815] font-black text-sm shadow-md hover:brightness-105 transition flex items-center justify-center gap-2 mt-2"
            >
              <Flame className="w-4 h-4 text-amber-950" />
              <span>대웅전 부처님 전에 소원등 즉시 밝히기</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 🪷 [종무행정 10만 신도 교적부 PC 와이드 4단 열(Multi-Column Grid) 종합 카드 컴포넌트]
  const renderMemberRowCard = (m) => {
    const pInfo = getMemberPrayerAndPaymentInfo(m)
    const zInfo = computeZodiacAndGanji(m.birth_year || (m.birth_date ? m.birth_date.slice(0, 4) : ''))
    const seju = m.family_members?.find((f) => f.relation?.includes('세주'))

    return (
      <div
        key={m.code}
        onClick={() => setActiveBelieverCode(m.code)}
        className={`p-4 sm:p-5 rounded-2xl transition cursor-pointer ${
          currentActiveBeliever?.code === m.code
            ? 'bg-[#FFFDF7] border-2 border-[#C59B27] shadow-md ring-2 ring-[#C59B27]/25'
            : 'bg-white border border-[#EAE2D3] hover:border-[#C59B27] hover:shadow-sm'
        }`}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 items-center">
          {/* ==================== 1열: 신도 기본 인적 & 연락처 (lg:col-span-2) ==================== */}
          <div className="lg:col-span-2 space-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-base text-[#1B1815]">
                {m.name} {m.dharma_name ? `(${m.dharma_name})` : ''}
              </span>
              {zInfo.ganji && (
                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-serif-kr font-bold text-[10.5px]">
                  {m.birth_year || (m.birth_date ? m.birth_date.slice(0, 4) : '')}년 ({zInfo.ganji} {zInfo.animal}띠)
                </span>
              )}
            </div>

            {/* 전화번호 & 거주지 주소 */}
            <div className="text-xs text-[#555555] space-y-0.5 pt-0.5">
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#8A6510] shrink-0" />
                <span className="font-mono font-bold text-[#1B1815]">{m.phone}</span>
                {m.tel && <span className="font-mono text-[#888888]">({m.tel})</span>}
              </div>
              <div className="text-[11.5px] text-[#777777] truncate" title={m.address}>
                🏠 {m.address || '제주특별자치도 제주시'}
              </div>
            </div>
          </div>

          {/* ==================== 2열: 🪔 대웅전 점등 상태 (독립 열 - 수직 일직선 정렬!) (lg:col-span-2) ==================== */}
          <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
            <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071] block">대웅전 점등 상태:</span>
            {pInfo.isLanternActive ? (
              <div className="space-y-1">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-50 via-amber-100 to-amber-200/90 text-amber-950 border border-amber-300 font-black text-xs shadow-xs cursor-pointer hover:brightness-95 transition"
                  onClick={() => {
                    setLanternTargetMember(m)
                    setAdminLanternType(pInfo.longestActiveLantern?.id || 'indeung_1yr')
                    setAdminLanternCategory('가족건강')
                    setAdminLanternWish(PRAYER_CATEGORY_TEMPLATES['가족건강'] || '')
                    setAdminLanternPaid(true)
                  }}
                  title={`[대웅전 3대 점등 현황]\n1. 1일등: ${pInfo.lanterns[0].active ? '🔥 점등' : '⚪ 소등'}\n2. 100일등: ${pInfo.lanterns[1].active ? `🔥 점등 (D-${pInfo.lanterns[1].daysLeft})` : '⚪ 소등'}\n3. 1년등: ${pInfo.lanterns[2].active ? `🔥 점등 (D-${pInfo.lanterns[2].daysLeft})` : '⚪ 소등'}\n(클릭 시 등 연장/점등창 열기)`}
                >
                  {/* 등 표시 3개 자리: 켜진 등 위치에 불꽃(🔥) 점등, 꺼진 위치에 회색 점(⚪) */}
                  <span className="flex items-center gap-1.5 mr-0.5" title="대웅전 점등 슬롯: 1일등 | 100일등 | 1년등">
                    {(pInfo.lanterns || []).map((lt) =>
                      lt.active ? (
                        <span key={lt.id} className="relative flex items-center justify-center w-3 h-3" title={`${lt.fullName}: 실시간 점등중`}>
                          <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500 animate-pulse drop-shadow-xs" />
                        </span>
                      ) : (
                        <span
                          key={lt.id}
                          className="w-2 h-2 rounded-full bg-stone-300 ring-1 ring-stone-300/80 shrink-0"
                          title={`${lt.fullName}: 소등`}
                        />
                      )
                    )}
                  </span>

                  <span>
                    {pInfo.longestActiveLantern?.id === 'lantern_1d'
                      ? '1일등 (점등)'
                      : `${pInfo.longestActiveLantern?.label} (D-${pInfo.longestActiveLantern?.daysLeft})`}
                  </span>
                </span>
                <span className="text-[10px] text-amber-800 font-medium block">
                  대웅전 실시간 축원 봉안
                </span>
              </div>
            ) : (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setLanternTargetMember(m)
                    setAdminLanternType('lantern_1d')
                    setAdminLanternCategory('가족건강')
                    setAdminLanternWish(PRAYER_CATEGORY_TEMPLATES['가족건강'] || '')
                    setAdminLanternPaid(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 hover:bg-amber-50 text-stone-500 hover:text-amber-800 border border-stone-200 hover:border-amber-300 transition text-[11px] font-medium shadow-xs"
                  title="3대 점등 미점등 상태 (클릭 시 소원등 즉시 켜기)"
                >
                  <span className="flex items-center gap-1.5 mr-0.5">
                    <span className="w-2 h-2 rounded-full bg-stone-300" />
                    <span className="w-2 h-2 rounded-full bg-stone-300" />
                    <span className="w-2 h-2 rounded-full bg-stone-300" />
                  </span>
                  <span>⚪ 소등 (등 미점등)</span>
                </button>
                <span className="text-[10px] text-stone-400 block">
                  부처님 전 점등 대기
                </span>
              </div>
            )}
          </div>

          {/* ==================== 3열: 🪷 부처님 전 축원 발원문 & 기원분야 (lg:col-span-2) ==================== */}
          <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071]">부처님 전 축원 발원:</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-bold shrink-0">
                {pInfo.wishCategory}
              </span>
            </div>

            {/* 실제 축원 발원문 카드 (클릭 시 점등/발원문 편집 모달 연결) */}
            <div
              className="p-2 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] text-xs group hover:border-[#C59B27] hover:bg-[#FFFDF9] transition cursor-pointer"
              title={`[부처님 전 축원 발원문]\n기원분야: ${pInfo.wishCategory}\n내용: ${pInfo.wishText}\n(클릭 시 발원문 편집 및 점등)`}
              onClick={() => {
                setLanternTargetMember(m)
                setAdminLanternType(pInfo.longestActiveLantern?.id || 'indeung_1yr')
                setAdminLanternCategory(pInfo.wishCategory || '가족건강')
                setAdminLanternWish(pInfo.wishText)
                setAdminLanternPaid(pInfo.paymentStatus === 'settled')
              }}
            >
              <p className="text-[11px] text-[#3A332C] font-serif-kr line-clamp-2 leading-relaxed italic break-keep">
                "{pInfo.wishText}"
              </p>
            </div>

            {/* 가족 등록 정보가 있는 경우 보조 칩 표기 (있을 때만 표시) */}
            {m.family_members && m.family_members.length > 0 && (
              <div
                className="flex items-center gap-1 text-[10px] text-[#777777] truncate pt-0.5"
                title={`가족 명단: ${m.family_members.map((f) => `${f.name}(${f.relation})`).join(', ')}${seju ? ` | 세주: ${seju.name}` : ''}`}
              >
                <span className="px-1.5 py-0.2 rounded bg-stone-100 text-stone-600 font-medium shrink-0">
                  가족 {m.family_members.length}인{seju ? ` (${seju.name})` : ''}
                </span>
                <span className="truncate">
                  {m.family_members.map((f) => f.name).join(', ')}
                </span>
              </div>
            )}
          </div>

          {/* ==================== 4열: 2번(기도·불사 접수) 왼쪽에, 1번(접수/입금날짜) 오른쪽에 나란히! (lg:col-span-4) ==================== */}
          <div className="lg:col-span-4 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-start gap-3">
              {/* 2번: 🪔 기도·불사 접수 현황 */}
              <div className="space-y-1 min-w-0 shrink-0">
                <span className="lg:hidden text-[10.5px] font-bold text-[#8C8071] block">기도·불사 접수 현황:</span>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold border ${pInfo.prayerBadgeColor}`}>
                    {pInfo.prayerTypeBadge}
                  </span>
                  <span className="text-[10.5px] text-[#8C8071]">공덕 {Number(m.merit_count || 0).toLocaleString()}</span>
                </div>
                <strong className="text-xs text-[#1B1815] block truncate font-serif-kr" title={pInfo.prayerTitle}>
                  {pInfo.prayerTitle}
                </strong>
                {pInfo.prayerTypeBadge === '미접수' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLanternTargetMember(m)
                      setAdminLanternType('lantern_1d')
                      setAdminLanternCategory('가족건강')
                      setAdminLanternWish(PRAYER_CATEGORY_TEMPLATES['가족건강'] || '')
                      setAdminLanternPaid(true)
                    }}
                    className="mt-0.5 text-[10.5px] font-bold text-amber-700 hover:text-amber-900 flex items-center gap-1 hover:underline"
                  >
                    <Flame className="w-3 h-3 text-amber-600" />
                    <span>+ 소원등 켜기 접수</span>
                  </button>
                ) : (
                  <span className="text-[10px] text-[#8C8071] block mt-0.5">
                    매일 사시예불 축원 연동중
                  </span>
                )}
              </div>

              {/* 1번: 📅 접수날짜 & 💳 입금날짜 분리 표기 (2번 오른쪽에 바로 붙여서 빈공간 축소!) */}
              <div className="p-2 px-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D3] space-y-1 text-xs shrink-0 min-w-[150px]">
                <div className="flex items-center justify-between text-[11px] gap-2">
                  <span className="text-[#777777] flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#8A6510]" />
                    <span>접수날짜:</span>
                  </span>
                  <strong className="font-mono text-[#1B1815]">{pInfo.appliedDate}</strong>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-0.5 border-t border-[#F0EAE1] gap-2">
                  <span className="text-[#777777] flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#8A6510]" />
                    <span>입금날짜:</span>
                  </span>
                  <strong className={`font-mono ${pInfo.paymentStatus === 'settled' ? 'text-emerald-700' : 'text-amber-700 font-bold'}`}>
                    {pInfo.paidDate}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== 5열: 💰 보시금·입금처리 & 종무소 액션 (간략 2줄 구성!) (lg:col-span-2) ==================== */}
          <div className="lg:col-span-2 space-y-1.5 lg:border-l lg:border-[#F0EAE1] lg:pl-3.5 min-w-0">
            {/* 1줄: 보시금 입금 상태 배지 & 금액 & 원터치 토글 버튼 */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                {pInfo.paymentAmount === 0 ? (
                  <span className="px-1.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-300 font-black text-[10.5px] flex items-center gap-0.5 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                    <span>무료</span>
                  </span>
                ) : pInfo.paymentStatus === 'settled' ? (
                  <span className="px-1.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-[10.5px] flex items-center gap-0.5 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                    <span>완납</span>
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10.5px] flex items-center gap-0.5 shrink-0">
                    <Clock className="w-3 h-3 text-amber-700 shrink-0" />
                    <span>대기</span>
                  </span>
                )}
                <span className="font-mono font-bold text-xs text-[#1B1815] truncate">
                  {pInfo.paymentAmount === 0 ? '0원' : `${pInfo.paymentAmount.toLocaleString()}원`}
                </span>
              </div>

              {pInfo.paymentAmount > 0 && (
                <button
                  type="button"
                  onClick={() => handleTogglePaymentStatus(m.code)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition border shrink-0 ${
                    pInfo.paymentStatus === 'settled'
                      ? 'bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#777777] border-[#DDD4C4]'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800 shadow-xs'
                  }`}
                  title={pInfo.paymentStatus === 'settled' ? '입금 대기 상태로 변경' : '입금 완납 확인 처리'}
                >
                  {pInfo.paymentStatus === 'settled' ? '대기로' : '완납확인✓'}
                </button>
              )}
            </div>

            <div className="pt-1 border-t border-[#F0EAE1] flex items-center justify-between text-[11px]">
              <span className="text-[10px] text-[#A09383]">클릭 시 선택</span>
              <span className="text-[10px] font-bold text-[#8A6510] bg-[#FAF3DF] px-2 py-0.5 rounded-md border border-[#E8D4A2]">
                상단 툴바 대상
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const getRecommenderName = (parentCode) => {
    if (!parentCode) return '-'
    if (parentCode === '55570267') return '양영문 신도회장'
    if (parentCode === '33065540' || parentCode === '55400267') return '김철수 총괄위원장'
    if (parentCode === '53872248') return '유광수 포교위원장'
    if (parentCode === '83855838') return '오다혜 포교위원장'
    if (parentCode === '35651669') return '임평종 포교위원장'
    const parent = (members || []).find((m) => m.code === parentCode)
    return parent ? `${parent.name} (${parent.role === 'agent' ? '포교위원장' : parent.role === 'master' ? '총괄위원장' : parent.role === 'temple_admin' ? '신도회장' : '포교위원'})` : parentCode
  }


  // 수당 정산 원장 필터링
  const filteredSettlements = useMemo(() => {
    let list = settlements || []
    if (settlementStatusFilter !== 'all') {
      list = list.filter((s) => s.payment_status === settlementStatusFilter)
    }
    if (settlementAgentFilter !== 'all') {
      list = list.filter((s) => s.agent_1st_code === settlementAgentFilter)
    }
    return list
  }, [settlements, settlementStatusFilter, settlementAgentFilter])

  // 사찰 전산 통합 KPI 집계
  const adminKPIs = useMemo(() => {
    const totalMembers = members.length
    const totalBelievers = members.filter((m) => m.role === 'believer').length
    const totalAgents = members.filter((m) => m.role === 'agent' || m.role === 'committee_member').length
    const totalAdmins = members.filter((m) => m.role === 'temple_admin' || m.role === 'master').length
    const totalPrayersCount = activeSasiPrayers.length
    const totalSettlementAmount = settlements.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0)
    const settledCount = settlements.filter((s) => s.payment_status === 'settled').length
    const confirmedCount = settlements.filter((s) => s.payment_status === 'confirmed').length
    const templeFund = Math.round(totalSettlementAmount * 0.5)
    const missionFund = totalSettlementAmount - templeFund
    return {
      totalMembers,
      totalBelievers,
      totalAgents,
      totalAdmins,
      totalPrayersCount,
      totalSettlementAmount,
      settledCount,
      confirmedCount,
      templeFund,
      missionFund,
    }
  }, [members, activeSasiPrayers, settlements])

  // 정산 원장 수당 지급 상태 원클릭 토글
  const handleToggleSettlementStatus = (id) => {
    setSettlements((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const next = s.payment_status === 'settled' ? 'confirmed' : 'settled'
          return { ...s, payment_status: next }
        }
        return s
      })
    )
    playSingingBowlSound()
    showToast('수당 지급 상태가 실시간 반영되었습니다.')
  }

  // 정산 원장 전체 복사 (카카오톡 및 회계 보고용)
  const handleCopySettlementsReport = () => {
    const lines = [
      `卍 [제주 소원사] 위패 봉안 및 수당 정산 원장 집계표`,
      `기준일: ${new Date().toLocaleDateString('ko-KR')}`,
      `총 봉안액: ${adminKPIs.totalSettlementAmount.toLocaleString()}원`,
      `사찰 불사금(50%): ${adminKPIs.templeFund.toLocaleString()}원`,
      `지급완료: ${adminKPIs.settledCount}건 / 수당확정(미지급): ${adminKPIs.confirmedCount}건`,
      `------------------------------------------------`,
      ...filteredSettlements.map((s, idx) => {
        const st = s.payment_status === 'settled' ? '[지급완료]' : '[수당확정]'
        return `${idx + 1}. ${s.believer_name} (${s.item_name}) | ${Number(s.total_amount).toLocaleString()}원 | 유치: ${s.agent_1st_name} | 상태: ${st}`
      }),
      `------------------------------------------------`,
      `디지털 전산 총괄: 제주AI파트너 (Platform © Jeju AI Partner)`,
    ]
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n'))
      showToast('📋 정산 집계표가 복사되었습니다! 카톡이나 메모장에 붙여넣으실 수 있습니다.')
    }
  }

  useEffect(() => {
    if (currentUser) {
      const displayName = currentUser.dharma_name
        ? `${currentUser.name} (${currentUser.dharma_name})`
        : currentUser.name
      setWishName(displayName)
      setWishPhone(currentUser.phone)
      setWishBirthDate(currentUser.birth_date || '')
      setWishLunarSolar(currentUser.lunar_solar || '음력')
      setProfileForm({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        password_pin: currentUser.password_pin || '0000',
        dharma_name: currentUser.dharma_name || '',
        birth_date: currentUser.birth_date || '',
        lunar_solar: currentUser.lunar_solar || '음력',
        address: currentUser.address || '',
        family_memo: currentUser.family_memo || '',
        bank_name: currentUser.bank_name || '',
        bank_account: currentUser.bank_account || '',
        account_holder: currentUser.account_holder || '',
      })
    } else {
      setWishName('')
      setWishPhone('')
      setWishBirthDate('')
      setWishLunarSolar('음력')
    }
  }, [currentUser])

  // 🪷 [오전 11시 사시예불 축원 원만회향 알림 팝업 감지 엔진]
  // 소원등을 켰던 신도님이 11:00 예불 회향 이후 접속 시 감동의 회향 팝업 하루 1회만 노출
  useEffect(() => {
    const now = new Date()
    const todayKey = formatLocalDateKey(now)
    const seenKey = `sowonsa_hoehang_seen_${todayKey}`

    const hasSeenCookie = () => {
      try {
        return document.cookie.split(';').some((c) => c.trim().startsWith(`${seenKey}=true`))
      } catch (e) {
        return false
      }
    }

    const markHoehangSeenToday = () => {
      hoehangDismissedRef.current = true
      try {
        localStorage.setItem(seenKey, 'true')
        sessionStorage.setItem(seenKey, 'true')
      } catch (e) {}
      try {
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
        document.cookie = `${seenKey}=true; expires=${endOfDay.toUTCString()}; path=/; SameSite=Lax`
      } catch (e) {}
      try {
        const raw = localStorage.getItem('sowonsa_7day_lantern')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed.sasi_date_key === todayKey && !parsed.hoehang_seen) {
            parsed.hoehang_seen = true
            localStorage.setItem('sowonsa_7day_lantern', JSON.stringify(parsed))
          }
        }
      } catch (e) {}
    }

    // 1) 이번 세션에서 이미 노출/닫았거나, 오늘 이미 본 경우 절대 재노출 안 함
    if (hoehangDismissedRef.current) return
    try {
      if (
        localStorage.getItem(seenKey) === 'true' ||
        sessionStorage.getItem(seenKey) === 'true' ||
        hasSeenCookie()
      ) {
        hoehangDismissedRef.current = true
        return
      }
    } catch (e) {}

    const isPast11AM = now.getHours() >= 11
    if (!isPast11AM) return

    // 2) localStorage 7일 소원등 데이터 확인
    let candidate = null
    try {
      const raw = localStorage.getItem('sowonsa_7day_lantern')
      if (raw) {
        const parsed = JSON.parse(raw)
        // 오늘이 회향일(sasi_date_key === todayKey)이고 11시가 지났거나 회향 만료된 경우 (이미 회향 확인한 경우 제외)
        if (parsed.sasi_date_key === todayKey && !parsed.hoehang_seen) {
          candidate = parsed
        }
      }
    } catch (e) {}

    // 3) prayers 배열에서 본인 최근 기도 확인
    if (!candidate && prayers && prayers.length > 0) {
      const cleanUserPhone = (currentUser?.phone || wishPhone || '').replace(/[^0-9]/g, '')
      const userCode = currentUser?.code || ''
      const userName = currentUser?.name || wishName || ''

      if (cleanUserPhone || userCode || userName) {
        const myPrayer = prayers.find((p) => {
          if (!p || !p.created_at) return false
          const pTime = new Date(p.created_at).getTime()
          if (isNaN(pTime)) return false
          const pPhone = (p.believer_phone || '').replace(/[^0-9]/g, '')
          const pCode = p.member_code || ''
          const pName = p.believer_name || ''
          const isMe =
            (cleanUserPhone && pPhone && cleanUserPhone === pPhone) ||
            (userCode && pCode && userCode === pCode) ||
            (userName && pName && (pName.includes(userName) || userName.includes(pName)))
          if (!isMe) return false
          const sched = computeSasiSchedule(pTime)
          return sched.sasiDateKey === todayKey
        })
        if (myPrayer) {
          candidate = {
            believer_name: myPrayer.believer_name,
            believer_phone: myPrayer.believer_phone || currentUser?.phone || '',
            wish_category: myPrayer.wish_category || '대웅전 소원등',
            wish_text: myPrayer.wish_text || '',
            streak: userLanternStats.streak,
            total_count: userLanternStats.totalCount,
            sasi_date_key: todayKey,
          }
        }
      }
    }

    if (candidate) {
      // 팝업이 노출되는 즉시 오늘 확인 처리하여 하루 1회만 표시되도록 보장
      markHoehangSeenToday()
      setHoehangModalData(candidate)
    }
  }, [currentUser, prayers, wishPhone, wishName, lanternData])

  // 클라우드 및 계정 연동 7일 소원등 자동 동기화 (기기 간 실시간 동기화: PC에서 켜면 폰에서도 자동 점등)
  useEffect(() => {
    if (!prayers || prayers.length === 0) return

    // 현재 로그인된 회원 또는 폼 입력 정보 기준 매칭
    const cleanUserPhone = (currentUser?.phone || wishPhone || '').replace(/[^0-9]/g, '')
    const userCode = currentUser?.code || ''
    const userName = currentUser?.name || wishName || ''

    if (!cleanUserPhone && !userCode && !userName) return

    const myLatestPrayer = prayers.find((p) => {
      if (!p || !p.created_at) return false
      const parsedTime = new Date(p.created_at).getTime()
      if (isNaN(parsedTime)) return false
      const pCat = p.wish_category || ''
      if (
        pCat.includes('위패') ||
        pCat.includes('생전예수재') ||
        pCat.includes('삼성각') ||
        pCat.includes('기와') ||
        pCat.includes('단청') ||
        pCat.includes('명패') ||
        pCat.includes('인등') ||
        pCat.includes('100일') ||
        pCat.includes('49재') ||
        pCat.includes('천도재') ||
        pCat.includes('공양미') ||
        pCat.includes('반려동물')
      ) {
        return false
      }
      const pPhone = (p.believer_phone || '').replace(/[^0-9]/g, '')
      const pCode = p.member_code || ''
      const pName = p.believer_name || ''

      const matchPhone = cleanUserPhone && pPhone && cleanUserPhone === pPhone
      const matchCode = userCode && pCode && userCode === pCode
      const matchName = userName && pName && (pName.includes(userName) || userName.includes(pName))

      return matchPhone || matchCode || matchName
    })

    if (myLatestPrayer) {
      const prayerTime = new Date(myLatestPrayer.created_at).getTime()
      const schedule = computeSasiSchedule(prayerTime)

      if (schedule.expireAt > Date.now()) {
        const syncedLantern = {
          member_code: myLatestPrayer.member_code || currentUser?.code || '',
          believer_name: myLatestPrayer.believer_name,
          believer_phone: myLatestPrayer.believer_phone || currentUser?.phone || '',
          wish_category: myLatestPrayer.wish_category || '가족건강',
          wish_text: myLatestPrayer.wish_text || '',
          lit_at: prayerTime,
          expire_at: schedule.expireAt,
          sasi_date_key: schedule.sasiDateKey,
          streak: userLanternStats.streak,
          total_count: userLanternStats.totalCount,
        }
        setLanternData(syncedLantern)
        try {
          localStorage.setItem('sowonsa_7day_lantern', JSON.stringify(syncedLantern))
        } catch (e) {}
      } else {
        // 🌟 회향 만료(11시 지남) 시 소등 상태 확실히 보장 (캐시 및 상태 즉시 초기화)
        setLanternData(null)
        try {
          localStorage.removeItem('sowonsa_7day_lantern')
        } catch (e) {}
      }
    }
  }, [currentUser, prayers, wishPhone, wishName])

  // 🪔 소원등이 현재 켜져 있는 상태(isLanternLit)라면 오늘의 소원등 공덕(1일 1회 1,000)을 즉시 자동 동기화/보장
  // (제거됨) 과거에는 여기서 장부(daily_merits)만 기록하고 누적(merit_count)은 올리지 않아 장부와 누적이 어긋났음.
  // 이제 소원등 공덕은 점등 확인(handleConfirmSubmittedPrayer) 단 한 곳에서만 적립한다.

  // 사경/법문/경전공부/지혜퀴즈 탭 상태
  const [sutraSubTab, setSutraSubTab] = useState('copy') // 'copy' | 'wisdom' | 'study' | 'quiz'
  const [selectedSutraIdx, setSelectedSutraIdx] = useState(0)
  const [sutraInput, setSutraInput] = useState('')
  const [sutraCompleted, setSutraCompleted] = useState(false)
  const [sutraDailyVersion, setSutraDailyVersion] = useState(0)
  const [sanctuaryDailyVersion, setSanctuaryDailyVersion] = useState(0)
  const [lanternDailyVersion, setLanternDailyVersion] = useState(0)
  const [moktakDailyVersion, setMoktakDailyVersion] = useState(0)

  // 🏛️ SaaS 사찰별 공덕 정책 상태 (DB temple_merit_policies 실시간 연동 + 기본값 fallback)
  const [meritPolicy, setMeritPolicy] = useState(() => getActiveMeritPolicy())
  useEffect(() => {
    const unsub = subscribeMeritPolicy((next) => setMeritPolicy(next))
    fetchTempleMeritPolicy()
    return unsub
  }, [])

  // 🏦 오늘의 공덕 거래 장부 합계 (서버 merit_ledger 기준, 화면 "오늘의 신행 공덕"의 유일한 출처)
  const [todayLedger, setTodayLedger] = useState({})
  const todayLedgerCode = currentUser?.code || ''
  useEffect(() => {
    let cancelled = false
    if (!todayLedgerCode) {
      setTodayLedger({})
      return undefined
    }
    fetchTodayLedger(todayLedgerCode).then((sums) => {
      if (!cancelled) setTodayLedger(sums)
    })
    return () => {
      cancelled = true
    }
  }, [todayLedgerCode])

  // 모든 공덕 적립의 단일 통로: 서버 장부에 기록 → 응답 balance로 누적 화면 반영
  const grantMeritFor = async (activity, memberCode, ref = '') => {
    const res = await grantMerit(activity, memberCode, ref)
    if (res && typeof res.balance === 'number') {
      setMembers((prev) => prev.map((m) => (m.code === memberCode ? { ...m, merit_count: res.balance } : m)))
    }
    if (res && res.earned > 0 && memberCode === currentUser?.code) {
      setTodayLedger((prev) => ({
        ...prev,
        [activity]: (Number(prev[activity]) || 0) + res.earned,
        [`${activity}_count`]: (Number(prev[`${activity}_count`]) || 0) + 1,
      }))
    }
    return res || { earned: 0 }
  }
  const [showMeritCertModal, setShowMeritCertModal] = useState(false)
  const [meritCertType, setMeritCertType] = useState('lantern') // 'lantern' | 'sutra'
  const [isCapturingCert, setIsCapturingCert] = useState(false)
  const meritCertRef = useRef(null)
  const [moktakCount, setMoktakCount] = useState(0)
  const [guestMeritCount, setGuestMeritCount] = useState(() => {
    try {
      const saved = localStorage.getItem('sowonpray_guest_merit')
      return saved ? parseInt(saved, 10) || 0 : 0
    } catch {
      return 0
    }
  })

  // 불교명언 & 연꽃 말씀 뽑기 상태
  const [selectedLotusIdx, setSelectedLotusIdx] = useState(null)
  const [selectedMoodId, setSelectedMoodId] = useState('anxious')

  // 쉬운 3분 경전공부 상태 (날짜에 따라 오늘의 추천 5강이 자동 순환되며 전체 펼치기도 지원)
  const totalLessonBatches = Math.ceil(SUTRA_STUDY_LESSONS.length / 5)
  const initialDailyBatch = (Math.floor(Date.now() / 86400000) + 1) % totalLessonBatches
  const [lessonBatchIdx, setLessonBatchIdx] = useState(initialDailyBatch)
  const [showAllLessons, setShowAllLessons] = useState(false)
  const [selectedLessonIdx, setSelectedLessonIdx] = useState(initialDailyBatch * 5)
  const [completedLessons, setCompletedLessons] = useState(() => {
    try {
      const saved = localStorage.getItem('sowonpray_completed_lessons_v1')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('sowonpray_completed_lessons_v1', JSON.stringify(completedLessons))
    } catch {
      // ignore storage errors
    }
  }, [completedLessons])

  // 재미로 푸는 불교 지혜 퀴즈 상태
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizSelectedOption, setQuizSelectedOption] = useState(null)
  const [solvedQuizIds, setSolvedQuizIds] = useState([])

  // 한국어 음성 낭독 상태 및 오디오 제어 (클라우드 고음질 MP3 + Web Speech 하이브리드)
  // autoVoiceEnabled: 사용자가 🔊 소리를 켜둔 상태를 기억하여 '다른 말씀'이나 다른 경전 클릭 시에도 자동으로 낭독 유지
  const [speakingId, setSpeakingId] = useState(null)
  const [autoVoiceEnabled, setAutoVoiceEnabled] = useState(false)
  const speechAudioRef = useRef(null)

  // 모바일 브라우저 음성 목록 사전 로드 (Web Speech API 백업용)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.getVoices()
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices()
        }
      }
    } catch (e) {}
  }, [])

  const stopSpeech = (disableAuto = false) => {
    // 1. 진행 중인 클라우드 오디오 스트림 즉각 정지
    try {
      if (speechAudioRef.current) {
        speechAudioRef.current.pause()
        speechAudioRef.current.currentTime = 0
        speechAudioRef.current = null
      }
    } catch (e) {}

    // 2. 브라우저 내장 Web Speech API 정지
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    } catch (e) {}

    setSpeakingId(null)
    if (disableAuto) {
      setAutoVoiceEnabled(false)
    }
  }

  // 2차 백업: 기기 내장 Web Speech API 발성
  const fallbackToWebSpeech = (id, cleanText) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeakingId(null)
        return
      }
      const u = new SpeechSynthesisUtterance(cleanText)
      u.lang = 'ko-KR'
      u.rate = 0.92
      u.pitch = 1.0
      u.onend = () => setSpeakingId(null)
      u.onerror = () => setSpeakingId(null)
      window.__activeUtterance = u
      setSpeakingId(id)
      window.speechSynthesis.speak(u)
    } catch (e) {
      setSpeakingId(null)
    }
  }

  // 강제 새 낭독 시작 (다른 말씀 / 다른 경전 클릭 시 음성 모드 유지하면서 즉시 새 말씀 낭독)
  const startSpeech = (id, rawText) => {
    try {
      // 진행 중인 이전 음성만 멈춤 (autoVoiceEnabled 유지)
      if (speechAudioRef.current) {
        try {
          speechAudioRef.current.pause()
          speechAudioRef.current = null
        } catch (e) {}
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch (e) {}
      }

      // 괄호 한자 등 정제
      const cleanText = String(rawText || '')
        .replace(/\([一-龥\s·,]+\)/g, '')
        .replace(/[《》“”"']/g, ' ')
        .replace(/[①②③④⑤]/g, '')
        .replace(/·/g, ', ')
        .replace(/\s+/g, ' ')
        .trim()

      if (!cleanText) {
        setSpeakingId(null)
        return
      }

      setSpeakingId(id)

      // 목탁 소리처럼 HTML5 Audio 객체로 즉시 재생
      const audioUrl = '/api/tts?voice=Charon&v=3&text=' + encodeURIComponent(cleanText)
      const audio = new Audio(audioUrl)
      audio.preload = 'auto'
      speechAudioRef.current = audio

      audio.onended = () => {
        setSpeakingId(null)
        speechAudioRef.current = null
      }

      audio.onerror = () => {
        speechAudioRef.current = null
        fallbackToWebSpeech(id, cleanText)
      }

      const playPromise = audio.play()
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          speechAudioRef.current = null
          fallbackToWebSpeech(id, cleanText)
        })
      }
    } catch (e) {
      setSpeakingId(null)
    }
  }

  // 사용자가 🔊 스피커 버튼을 직접 눌렀을 때 토글:
  // - 켜져 있거나 자동 음성 모드일 때 누르면: 완전히 소리를 끄고 비활성화 (autoVoiceEnabled = false)
  // - 꺼져 있을 때 누르면: 소리를 켜고 자동 음성 모드 활성화 (autoVoiceEnabled = true) -> 다른 말씀 넘겨도 계속 낭독!
  const toggleSpeech = (id, rawText) => {
    if (speakingId === id || autoVoiceEnabled) {
      stopSpeech(true)
      return
    }
    setAutoVoiceEnabled(true)
    startSpeech(id, rawText)
  }

  // 탭 전환 시 낭독 자동 정지
  useEffect(() => {
    stopSpeech(false)
  }, [activeTab, sutraSubTab])

  // 로그인/회원가입 전환 상태 ('login' | 'signup')
  const [authMode, setAuthMode] = useState('login')
  const [showTestAccountSwitch, setShowTestAccountSwitch] = useState(false)
  const [showLoginPw, setShowLoginPw] = useState(false)
  const [rememberLogin, setRememberLogin] = useState(() => {
    try {
      return localStorage.getItem('sowonpray_remember_login') !== 'false'
    } catch {
      return true
    }
  })
  const [loginIdInput, setLoginIdInput] = useState(() => {
    try {
      return localStorage.getItem('sowonpray_saved_login_id') || ''
    } catch {
      return ''
    }
  })
  const [loginPwInput, setLoginPwInput] = useState(() => {
    try {
      return localStorage.getItem('sowonpray_saved_login_pw') || ''
    } catch {
      return ''
    }
  })

  // 비밀번호 관리에 저장된 계정 목록 (중복 없이 8자리 고유코드 기준 관리)
  const [savedLoginAccounts, setSavedLoginAccounts] = useState(() => {
    const defaultAccounts = [
      { code: '33065540', phone: '010-3306-5540', name: '김철수', dharma_name: '보현행', pw: '4157' },
      { code: '22662207', phone: '010-2266-2207', name: '양형심', dharma_name: '대지월', pw: '2207' },
      { code: '99085540', phone: '010-9908-5540', name: '김나현', dharma_name: '', pw: '5540' },
      { code: '55570267', phone: '010-5557-0267', name: '양영문', dharma_name: '창건주', pw: '0267' },
    ]
    try {
      const saved = localStorage.getItem('sowonpray_saved_accounts_v2')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const map = new Map()
          ;[...defaultAccounts, ...parsed].forEach((item) => {
            if (item && (item.code || item.phone)) {
              const code8 = extractPhone8Code(item.code || item.phone)
              map.set(code8, {
                ...item,
                code: code8,
                phone: formatPhone11(item.phone || code8),
              })
            }
          })
          return Array.from(map.values())
        }
      }
      return defaultAccounts
    } catch {
      return defaultAccounts
    }
  })

  // 로그인 아이디(전화번호)가 변경되거나 브라우저에서 자동완성될 때 해당 계정의 비밀번호로 자동 동기화
  const lastSyncedCodeRef = useRef('')
  const getExpectedPwForId = (rawId) => {
    let code8 = extractPhone8Code(rawId)
    if (code8 === '49121083') {
      code8 = '55570267'
    }
    if (!code8 || code8.length < 8) return ''
    const foundMember = members.find((m) => m.code === code8)
    const foundSaved = (savedLoginAccounts || []).find((a) => a.code === code8)
    const phoneLast4 = (foundMember?.phone || foundSaved?.phone || code8)
      .replace(/[^0-9]/g, '')
      .slice(-4)
    return (
      (foundMember?.password_pin && foundMember.password_pin.trim()) ||
      (foundSaved?.pw && foundSaved.pw.trim()) ||
      phoneLast4 ||
      '0000'
    )
  }

  useEffect(() => {
    let code8 = extractPhone8Code(loginIdInput)
    if (code8 === '49121083') code8 = '55570267'
    if (code8 && code8.length >= 8) {
      if (code8 !== lastSyncedCodeRef.current) {
        lastSyncedCodeRef.current = code8
        const expectedPw = getExpectedPwForId(code8)
        if (expectedPw) {
          setLoginPwInput(expectedPw)
        }
      }
    } else {
      lastSyncedCodeRef.current = ''
    }
  }, [loginIdInput, members, savedLoginAccounts])

  // 신규 회원가입 입력 상태
  const [signupName, setSignupName] = useState('')
  const [signupPhone, setSignupPhone] = useState('')
  const [signupPw, setSignupPw] = useState('0000')
  const [signupDharmaName, setSignupDharmaName] = useState('')
  const [signupBirthDate, setSignupBirthDate] = useState('')
  const [signupLunarSolar, setSignupLunarSolar] = useState('음력')
  const [signupAddress, setSignupAddress] = useState('')
  const [signupFamilyMemo, setSignupFamilyMemo] = useState('')

  // 포교위원 전산 탭: 총괄대표(master)일 때는 위원 선택 조회 가능, 일반 포교위원장일 때는 본인 고정
  const [selectedAgentCode, setSelectedAgentCode] = useState('33065540')
  useEffect(() => {
    if (
      currentUser &&
      (currentUser.role === 'agent' ||
        currentUser.role === 'temple_admin' ||
        currentUser.role === 'master')
    ) {
      setSelectedAgentCode(currentUser.code)
    }
  }, [currentUser])

  const activeAgent = useMemo(() => {
    if (currentUser?.role === 'agent') {
      return currentUser
    }
    return (
      members.find((m) => m.code === selectedAgentCode) ||
      currentUser ||
      members[0]
    )
  }, [members, selectedAgentCode, currentUser])

  // 현재 포교위원(activeAgent)의 산하 인연 신도 및 위원 목록 (직속 + 하위 모든 세대 전법 계보 무제한 심층 탐색)
  // [규칙] 오다혜, 유광수, 임평종 등 타 포교위원장(agent/master) 산하 회원을 제외한
  // 본인 산하의 모든 세대(2세대, 3세대, 4세대... n세대 무제한 심층 계보 전체)를 전부 누적 합산!
  const myAffiliatedMembers = useMemo(() => {
    if (!members || members.length === 0) return []
    if (!activeAgent || !activeAgent.code) return []

    const rootCode = activeAgent.code
    const downlineCodes = new Set()
    let queue = [rootCode]

    while (queue.length > 0) {
      const parentCode = queue.shift()
      members.forEach((m) => {
        // activeAgent의 하위로 등록된 인연 회원만 수집 (상위 추천인 및 양영문 회장님 절대 미포함)
        if (m.parent_code === parentCode && !downlineCodes.has(m.code) && m.code !== rootCode && m.role !== 'temple_admin') {
          // 타 포교위원장(agent/master/committee_head)의 산하 신도는 해당 위원장의 고유 실적이므로 제외
          if (parentCode !== rootCode) {
            const parentMember = members.find((p) => p.code === parentCode)
            if (parentMember && (parentMember.role === 'agent' || parentMember.role === 'master' || parentMember.role === 'committee_head')) {
              return
            }
          }
          downlineCodes.add(m.code)
          // 직속 위원(agent/master/committee_head)의 하위 회원은 해당 위원장의 고유 실적이므로 더 깊이 탐색(queue.push)하지 않음!
          const isAgentOrChairman = m.role === 'agent' || m.role === 'master' || m.role === 'committee_head'
          if (!isAgentOrChairman) {
            queue.push(m.code)
          }
        }
      })
    }

    // 만약 activeAgent가 포교위원장/마스터인 경우 본인도 명부에 표기할지 여부:
    // 산하 명부는 activeAgent의 '산하 회원들' 목록이므로 downlineCodes만 필터링!
    return members.filter((m) => downlineCodes.has(m.code))
  }, [members, activeAgent])

  // 현재 로그인 회원(currentUser)의 산하 인연 신도/위원 목록 및 통계 (실시간 동적 자동 집계)
  // [규칙] 타 포교위원장 산하 회원을 제외한, 본인 산하의 모든 세대(2세대, 3세대, 4세대... n세대 무제한 심층 계보 전체)를 전부 누적 합산!
  const currentUserAffiliatedMembers = useMemo(() => {
    if (!members || members.length === 0 || !currentUser?.code) return []
    const rootCode = currentUser.code
    const downlineCodes = new Set()
    let queue = [rootCode]

    while (queue.length > 0) {
      const parentCode = queue.shift()
      members.forEach((m) => {
        if (m.parent_code === parentCode && !downlineCodes.has(m.code) && m.code !== rootCode && m.role !== 'temple_admin') {
          // 타 포교위원장(agent/master/committee_head)의 산하 신도는 해당 위원장의 고유 실적이므로 탐색 제외
          if (parentCode !== rootCode) {
            const parentMember = members.find((p) => p.code === parentCode)
            if (parentMember && (parentMember.role === 'agent' || parentMember.role === 'master' || parentMember.role === 'committee_head')) {
              return
            }
          }
          downlineCodes.add(m.code)
          // 직속 위원(agent/master/committee_head)의 하위 신도는 해당 위원장의 고유 실적이므로 더 이상 하위 큐에 추가하지 않음
          const isAgentOrChairman = m.role === 'agent' || m.role === 'master' || m.role === 'committee_head'
          if (!isAgentOrChairman) {
            queue.push(m.code)
          }
        }
      })
    }
    return members.filter((m) => downlineCodes.has(m.code))
  }, [members, currentUser])

  // 현재 회원의 산하 인연 신도수 (동적 계산 우선 반영)
  const currentUserBelieversCount = useMemo(() => {
    const dynamicCount = currentUserAffiliatedMembers.filter((m) => m.role === 'believer').length
    if (dynamicCount > 0 || currentUserAffiliatedMembers.length > 0) {
      return dynamicCount
    }
    return Number(currentUser?.believers_count) || 0
  }, [currentUserAffiliatedMembers, currentUser])

  // 현재 회원의 산하 위패 봉안수 (동적 계산 및 DB값 중 최대치 보장)
  const currentUserWipaeCount = useMemo(() => {
    const dynamicWipae = currentUserAffiliatedMembers.reduce((sum, m) => sum + (Number(m.wipae_count) || 0), 0)
    return Math.max(dynamicWipae, Number(currentUser?.wipae_count) || 0)
  }, [currentUserAffiliatedMembers, currentUser])

  // 🇰🇷 한국 기준(KST / Asia/Seoul) 공식 오늘 날짜 키 (자정 00:00:00 리셋 정확도 100% 보장: YYYY-MM-DD)
  const getTodayDateKey = () => {
    return getTodayKey()
  }

  // 💰 실시간 신행 복덕 보시금 연산 (법연 1,000원 + 포교위원장 산하 1,000원 + [매일 3대 신행 최대 1,000원: 등 200원 + 사경 300원 + 목탁 500원])
  const userMeritReward = useMemo(() => {
    if (!currentUser) {
      return {
        isAgent: false,
        directBelieversCount: 0,
        directBelieversReward: 0,
        indirectBelieversCount: 0,
        indirectBelieversReward: 0,
        believersCount: 0,
        believersReward: 0,
        lanternCount: 0,
        lanternReward: 0,
        sutraCount: 0,
        sutraReward: 0,
        todaySutraRewardCount: 0,
        totalReward: 0,
      }
    }

    const isAgent =
      currentUser?.role === 'agent' ||
      currentUser?.role === 'master' ||
      currentUser?.role === 'committee_head' ||
      currentUser?.role === 'committee_member' ||
      currentUser?.role === 'temple_admin'

    // 1) 법연 연결 (직접 맺은 신도: 1인당 1,000원)
    const directBelieversCount = currentUserAffiliatedMembers.filter(
      (m) => m.parent_code === currentUser.code && m.role === 'believer'
    ).length
    const directBelieversReward = directBelieversCount * 1000

    // 2) 포교위원장 전용: 산하 전체 신규 가입자 1인당 1,000원 추가 (산하 전법 육성 보시금)
    // 타 포교위원장(유광수, 오다혜, 임평종 등) 산하를 제외한 본인 산하 모든 세대(2세대, 3세대, 4세대... n세대 무제한 심층 계보 전체) 인원 전부 실시간 반영
    const rawIndirectCount = currentUserAffiliatedMembers.filter(
      (m) => m.parent_code !== currentUser.code && m.role === 'believer'
    ).length
    const indirectBelieversCount = isAgent ? rawIndirectCount : 0
    const indirectBelieversReward = indirectBelieversCount * 1000

    // 총 법연 합계
    const believersCount = isAgent ? directBelieversCount + indirectBelieversCount : directBelieversCount
    const believersReward = directBelieversReward + indirectBelieversReward

    const todayKey = getTodayDateKey()
    const uCode = currentUser?.code || 'guest'

    // 🏦 오늘의 신행 공덕: 서버 장부(merit_ledger)와 브라우저 로컬 정진 내역을 안전하게 병합 (새 장부 생성 시 0으로 날아가지 않도록 보호)
    const ledgerPts = (key) => {
      const serverVal = Number(todayLedger?.[key]) || 0
      let localVal = 0
      try {
        const val = localStorage.getItem(`sowon_daily_merit_${key}_${uCode}_${todayKey}`)
        if (val) localVal = parseInt(val, 10) || 0
      } catch (e) {}
      return Math.max(serverVal, localVal)
    }

    const lanternPolicyPts = Number(meritPolicy?.lantern_points) || 300
    const giverPolicyPts = Number(meritPolicy?.inyeon_giver_points) || 1000
    const giverMaxCount = Number(meritPolicy?.inyeon_daily_max_count) || 10

    // 🌟 대표님 훈령: 소원등 오늘 공덕은 매일 오전 11시 사시예불 회향 주기 기준 (현재 점등 유효 상태인 경우에만 공덕 반영)
    const lanternCount = isLanternLit ? 1 : 0
    const lanternActual = ledgerPts('lantern')
    const lanternReward = lanternCount * (lanternActual > 0 ? lanternActual : lanternPolicyPts)
    const sanctuaryActual = ledgerPts('sanctuary')
    const sanctuaryCount = sanctuaryActual > 0 ? 1 : 0
    const sanctuaryReward = sanctuaryActual > 0 ? sanctuaryActual : 0
    const sutraActual = ledgerPts('sutra')
    const sutraCount = sutraActual > 0 ? 1 : 0
    const sutraReward = sutraActual > 0 ? sutraActual : 0
    const todaySutraRewardCount = sutraCount
    const inyeonGiverReward = ledgerPts('inyeon_giver')
    const inyeonGiverCount =
      Number(todayLedger?.inyeon_giver_count) > 0
        ? Math.min(giverMaxCount, Number(todayLedger.inyeon_giver_count))
        : Math.min(giverMaxCount, Math.floor(inyeonGiverReward / giverPolicyPts))

    // 🌸 신규회원공덕: 오늘 가입한 신규 일반 불자의 첫 점등 시에만 유효하며, 기존 회원 및 포교사/관리자는 원천 배제
    const isMasterOrAdmin = currentUser?.role === 'master' || currentUser?.role === 'agent' || currentUser?.role === 'temple_admin' || currentUser?.code === '33065540'
    const userCreatedAt = currentUser?.created_at ? new Date(currentUser.created_at) : null
    let isNewUserToday = false
    if (!isMasterOrAdmin) {
      if (userCreatedAt && !isNaN(userCreatedAt.getTime())) {
        const kstDate = getKoreaTime(userCreatedAt).dateKey
        isNewUserToday = kstDate === todayKey
      }
      // 🌟 안전망: 오늘 장부(merit_ledger 또는 localStorage)에 inyeon_receiver 내역이 있으면 신규 불자로 100% 확정!
      if (!isNewUserToday && ledgerPts('inyeon_receiver') > 0) {
        isNewUserToday = true
      }
    }
    const inyeonReceiverReward = isNewUserToday ? ledgerPts('inyeon_receiver') : 0
    const inyeonReceiverCount = inyeonReceiverReward > 0 ? 1 : 0

    // 8) 목탁멍/108배/염주는 공덕 포인트 적립 대상에서 제외 (0 처리)
    const moktakCount = 0
    const moktakReward = 0
    const todayMoktakRewardCount = 0

    // 9) 회원의 총 누적 공덕금 (이중 가산 완전 종결)
    // 🌟 대표님 훈령: 화면에서 점수를 임의로 또 더하는 '이중 가산'을 100% 영구 금지하고,
    // 신행 완료 시 장부에 단 1회 가산된 DB 공덕(currentUser.merit_count)을 100% 그대로 안전하게 표출한다!
    const totalReward = Number(currentUser?.merit_count) || 0
    const previousProtectedMerit = totalReward

    return {
      isAgent,
      directBelieversCount,
      directBelieversReward,
      indirectBelieversCount,
      indirectBelieversReward,
      believersCount,
      believersReward,
      lanternCount,
      lanternReward,
      sanctuaryCount,
      sanctuaryReward,
      sutraCount,
      sutraReward,
      todaySutraRewardCount,
      inyeonGiverCount,
      inyeonGiverReward,
      inyeonReceiverCount,
      inyeonReceiverReward,
      moktakCount,
      moktakReward,
      todayMoktakRewardCount,
      totalReward,
      previousProtectedMerit,
      todayLedger,
    }
  }, [currentUser, currentUserAffiliatedMembers, currentUserBelieversCount, userLanternStats, isLanternLit, lanternData, sutraDailyVersion, sanctuaryDailyVersion, lanternDailyVersion, moktakDailyVersion, prayers, todayLedger, meritPolicy])

  // 🌟 (기존 위험한 프론트엔드 자동 덮어쓰기 useEffect 완전 제거 - 상용 원장 불변성 확립)

  // 🌿 현재 로그인 회원의 산하 인연 신도 최근 가입순(최신순) 정렬 목록 & 필터 상태
  const [infoAffiliatedMode, setInfoAffiliatedMode] = useState('list') // 'list' | 'tree'
  const [recentMembersFilter, setRecentMembersFilter] = useState('all') // 'all' | 'direct'
  const [showAllRecentMembers, setShowAllRecentMembers] = useState(false)

  const recentAffiliatedMembers = useMemo(() => {
    let baseList = currentUserAffiliatedMembers
    // 총괄대표(master)의 '나의 인연 공덕 관리' 화면 표시에는 산하 독립 포교위원장 하위 신도까지 전체 계보를 통합 표시 (보시금 정산은 기존 currentUserAffiliatedMembers 유지)
    if (
      members &&
      members.length > 0 &&
      currentUser?.code &&
      (currentUser.role === 'master' || currentUser.code === '33065540')
    ) {
      const rootCode = currentUser.code
      const visited = new Set()
      const queue = [rootCode]
      while (queue.length > 0) {
        const parentCode = queue.shift()
        members.forEach((m) => {
          if (
            m.parent_code === parentCode &&
            !visited.has(m.code) &&
            m.code !== rootCode &&
            m.role !== 'temple_admin'
          ) {
            visited.add(m.code)
            queue.push(m.code)
          }
        })
      }
      baseList = members.filter((m) => visited.has(m.code))
    }
    return [...baseList].sort((a, b) => {
      const timeA = new Date(a.created_at || 0).getTime()
      const timeB = new Date(b.created_at || 0).getTime()
      if (timeB !== timeA) return timeB - timeA
      return String(b.code || '').localeCompare(String(a.code || ''))
    })
  }, [currentUserAffiliatedMembers, members, currentUser])

  // 산하 인연 회원 실시간 검색 & 필터링
  const filteredAffiliatedMembers = useMemo(() => {
    let list = myAffiliatedMembers || []
    if (adminMemberRoleFilter !== 'all') {
      if (adminMemberRoleFilter === 'believer') {
        list = list.filter((m) => m.role === 'believer')
      } else if (adminMemberRoleFilter === 'agent') {
        list = list.filter((m) => m.role === 'agent' || m.role === 'master')
      } else if (adminMemberRoleFilter === 'committee_member') {
        list = list.filter((m) => m.role === 'committee_member')
      }
    }
    if (adminMemberSearchQuery.trim()) {
      const q = adminMemberSearchQuery.trim().toLowerCase()
      const rawNum = q.replace(/[^0-9]/g, '')
      list = list.filter((m) => {
        const nameMatch = m.name?.toLowerCase().includes(q)
        const dharmaMatch = m.dharma_name?.toLowerCase().includes(q)
        const phoneMatch = rawNum && m.phone?.replace(/[^0-9]/g, '').includes(rawNum)
        const codeMatch = m.code?.includes(q)
        const addrMatch = m.address?.toLowerCase().includes(q)
        return nameMatch || dharmaMatch || phoneMatch || codeMatch || addrMatch
      })
    }
    return list
  }, [myAffiliatedMembers, adminMemberRoleFilter, adminMemberSearchQuery])

  // 모바일법당 A4 인쇄용 필터링
  const filteredPrintMembers = useMemo(() => {
    let list = myAffiliatedMembers || members || []
    if (memberPrintRoleFilter !== 'all') {
      if (memberPrintRoleFilter === 'believer') {
        list = list.filter((m) => m.role === 'believer')
      } else if (memberPrintRoleFilter === 'agent') {
        list = list.filter((m) => m.role === 'agent' || m.role === 'master')
      } else if (memberPrintRoleFilter === 'leadership') {
        list = list.filter((m) => m.role === 'temple_admin')
      }
    }
    if (memberPrintSearchQuery.trim()) {
      const q = memberPrintSearchQuery.trim().toLowerCase()
      const rawNum = q.replace(/[^0-9]/g, '')
      list = list.filter((m) => {
        const nameMatch = m.name?.toLowerCase().includes(q)
        const dharmaMatch = m.dharma_name?.toLowerCase().includes(q)
        const phoneMatch = rawNum && m.phone?.replace(/[^0-9]/g, '').includes(rawNum)
        const codeMatch = m.code?.includes(q)
        const addrMatch = m.address?.toLowerCase().includes(q)
        return nameMatch || dharmaMatch || phoneMatch || codeMatch || addrMatch
      })
    }
    return list
  }, [myAffiliatedMembers, members, memberPrintRoleFilter, memberPrintSearchQuery])

  // 총괄 정산 탭 신규 위패 시뮬레이션 입력 상태
  const [simBelieverName, setSimBelieverName] = useState('')
  const [simItemType, setSimItemType] = useState('생전예수재 황금위패 (1기)')
  const [simAmount, setSimAmount] = useState(2000000)
  const [simAgentCode, setSimAgentCode] = useState('33065540')

  // 입력된 신도 성함에 따라 기존 신도 및 유치 포교위원장 실시간 자동 매칭
  const matchedBelieverForSettlement = useMemo(() => {
    if (!simBelieverName.trim()) return null
    const raw = simBelieverName.trim()
    const clean = raw.replace(/\s*\(.*?\).*/g, '').trim()
    let found = members.find((m) => m.code === raw || m.code === clean)
    if (found) return found
    found = members.find((m) => m.name === raw || m.name === clean)
    if (found) return found
    found = members.find(
      (m) =>
        (clean.length >= 2 && m.name.includes(clean)) ||
        (m.dharma_name && clean.length >= 2 && m.dharma_name.includes(clean))
    )
    return found || null
  }, [simBelieverName, members])

  // 신도 성함 입력 시 유치 위원장 자동 매칭 핸들러
  const handleBelieverNameInput = (val) => {
    setSimBelieverName(val)
    if (!val.trim()) return
    const raw = val.trim()
    const clean = raw.replace(/\s*\(.*?\).*/g, '').trim()
    const found =
      members.find((m) => m.code === raw || m.code === clean) ||
      members.find((m) => m.name === raw || m.name === clean) ||
      (clean.length >= 2
        ? members.find(
            (m) =>
              m.name.includes(clean) ||
              (m.dharma_name && m.dharma_name.includes(clean))
          )
        : null)

    if (found) {
      // 신도의 직속 상위 추천인(parent_code)으로 100% 자동 매칭
      // (예: 유광수·오다혜·임평종 -> 상위 추천인 김철수 총괄대표, 김철수 -> 양영문 신도회장, 일반신도 -> 담당 위원장)
      if (found.parent_code) {
        setSimAgentCode(found.parent_code)
      } else {
        setSimAgentCode(found.code)
      }
    }
  }

  // 총괄 관리자용 신규 포교사/회원 등록 입력 상태
  const [adminNewName, setAdminNewName] = useState('')
  const [adminNewDharma, setAdminNewDharma] = useState('')
  const [adminNewPhone, setAdminNewPhone] = useState('')
  const [adminNewRole, setAdminNewRole] = useState('agent')
  const [adminNewParent, setAdminNewParent] = useState('55570267')

  // [종무소 종합 전산 ERP 모드]: 'family' (신도 & 가족 사주 전문 등록) | 'quick' (포교위원 빠른 등록) | 'excel' (기존 전산 엑셀 일괄 등록)
  const [adminRegMode, setAdminRegMode] = useState('family')

  // 종무소 신도 & 가족 사주 전문 등록 폼 상태
  const [regBelieverName, setRegBelieverName] = useState('')
  const [regBelieverDharma, setRegBelieverDharma] = useState('')
  const [regBelieverPhone, setRegBelieverPhone] = useState('')
  const [regBelieverAddress, setRegBelieverAddress] = useState('제주특별자치도 제주시 ')
  const [regBelieverParent, setRegBelieverParent] = useState('55570267') // 종무소 ERP 기본: 1번 본사(양영문 창건주 회장) 귀속
  const [regPrayerType, setRegPrayerType] = useState('none') // 'none' | 'lantern_1d' | 'prayer_100d' | 'indeung_1yr' | 'jesujae'
  const [regWishText, setRegWishText] = useState('')
  const [regFamilyList, setRegFamilyList] = useState([
    { id: 'fm-init-1', relation: '세주(가장)', name: '', birth_year: '', birth_date: '', lunar_solar: '음력', dharma_name: '' },
    { id: 'fm-init-2', relation: '배우자', name: '', birth_year: '', birth_date: '', lunar_solar: '음력', dharma_name: '' },
  ])

  // 기존 전산 엑셀 일괄 등록 폼 상태
  const [excelPasteText, setExcelPasteText] = useState('')
  const [excelParsedRows, setExcelParsedRows] = useState([])
  const [isExcelUploading, setIsExcelUploading] = useState(false)

  // 신도 상세 카드 편집 모드 및 편집 폼 상태
  const [isEditingMember, setIsEditingMember] = useState(false)
  const [memberEditForm, setMemberEditForm] = useState(null)

  // 로그인 핸들러
  const handleLogin = (e) => {
    e.preventDefault()
    let code8 = extractPhone8Code(loginIdInput)
    // 구 종무소 번호(010-4912-1083)로 로그인 시도 시에도 공식 단일 계정(010-5557-0267)으로 자동 연동
    if (code8 === '49121083') {
      code8 = '55570267'
    }
    const found = members.find((m) => m.code === code8)
    if (!found) {
      showToast('등록되지 않은 전화번호(아이디)입니다. 회원가입을 먼저 진행해 주세요.')
      return
    }
    const inputPw = loginPwInput.trim()
    const phoneLast4 = found.phone ? found.phone.replace(/[^0-9]/g, '').slice(-4) : ''
    // 비밀번호 우선순위:
    // 1) 본인이 설정/등록한 password_pin
    // 2) 아직 설정한 적 없는 기존 회원의 경우: 휴대전화 뒷 4자리 또는 '0000'
    const expectedPw = (found.password_pin && found.password_pin.trim()) || phoneLast4 || '0000'
    const isPwValid = Boolean(
      (inputPw && inputPw === expectedPw) ||
      (found.code === '55570267' && (inputPw === '0267' || inputPw === '1083' || inputPw === '0000'))
    )

    if (!isPwValid) {
      showToast('비밀번호가 일치하지 않습니다. (초기 비밀번호: 휴대전화 뒷 4자리 또는 0000)')
      return
    }
    setCurrentUserCode(found.code)
    // 비밀번호 관리 계정 목록에 중복 없이 8자리 고유코드 기준으로 저장/갱신
    const phoneFull = formatPhone11(found.phone || loginIdInput)
    const newEntry = {
      code: found.code,
      phone: phoneFull,
      name: found.name,
      dharma_name: found.dharma_name || '',
      pw: inputPw,
      lastLogin: Date.now(),
    }
    setSavedLoginAccounts((prev) => {
      const filtered = (prev || []).filter((item) => item.code !== found.code)
      const updated = [newEntry, ...filtered].slice(0, 5)
      try {
        localStorage.setItem('sowonpray_saved_accounts_v2', JSON.stringify(updated))
      } catch (e) {}
      return updated
    })
    if (rememberLogin) {
      try {
        localStorage.setItem('sowonpray_remember_login', 'true')
        localStorage.setItem('sowonpray_saved_login_id', loginIdInput.trim())
        localStorage.setItem('sowonpray_saved_login_pw', inputPw)
      } catch (e) {}
    } else {
      try {
        localStorage.setItem('sowonpray_remember_login', 'false')
        localStorage.removeItem('sowonpray_saved_login_id')
        localStorage.removeItem('sowonpray_saved_login_pw')
        setLoginIdInput('')
        setLoginPwInput('')
      } catch (e) {}
    }
    // 브라우저의 Google 비밀번호 관리자에 저장 요청 (Credential Management API)
    if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) {
      try {
        const cred = new window.PasswordCredential({
          id: found.phone ? found.phone.replace(/[^0-9]/g, '') : loginIdInput.trim(),
          password: inputPw,
          name: `${found.name}${found.dharma_name ? ` (${found.dharma_name})` : ''}`,
        })
        navigator.credentials.store(cred).catch(() => {})
      } catch (e) {}
    }
    playSingingBowlSound()
    showToast(
      `🙏 반갑습니다, ${found.name}${found.dharma_name ? `(${found.dharma_name})` : ''}님! 본인 계정으로 접속되었습니다.`
    )
    setActiveTab('home')
  }

  // 로그아웃 핸들러: 세션 종료 및 개인정보 보호 (로그아웃 시 소원등 로컬 상태도 안전하게 비워 타인 노출 방지)
  const handleLogout = () => {
    setCurrentUserCode('')
    setWishName('')
    setWishPhone('')
    setWishTarget('')
    setLanternData(null)
    try {
      localStorage.removeItem('sowonsa_7day_lantern')
      localStorage.setItem('sowonpray_current_user_v3', '')
      const isRemember = localStorage.getItem('sowonpray_remember_login') !== 'false'
      if (isRemember) {
        const savedId = localStorage.getItem('sowonpray_saved_login_id') || ''
        const savedPw = localStorage.getItem('sowonpray_saved_login_pw') || ''
        setLoginIdInput(savedId)
        setLoginPwInput(savedPw)
      } else {
        setLoginIdInput('')
        setLoginPwInput('')
      }
    } catch (e) {}
    showToast('로그아웃되었습니다. 로그인/가입 화면으로 전환됩니다.')
  }

  // 신규 회원가입 핸들러 (필수: 성함 + 전화번호 / 비밀번호 미입력 시 자동 0000 / 선택: 법명·생년월일·주소·가족메모)
  const handleSignup = (e) => {
    e.preventDefault()
    const code8 = extractPhone8Code(signupPhone)
    const finalPw = signupPw.trim() || '0000'
    if (!signupName.trim() || code8.length !== 8) {
      showToast('성함과 휴대폰 번호를 정확히 입력해 주세요.')
      return
    }
    if (members.some((m) => m.code === code8)) {
      showToast('이미 가입된 전화번호입니다. 로그인 탭에서 로그인해 주세요.')
      setAuthMode('login')
      setLoginIdInput(signupPhone)
      return
    }

    const formattedPhone = formatPhone11(signupPhone)
    const newMember = {
      code: code8,
      phone: formattedPhone,
      password_pin: finalPw,
      name: signupName.trim(),
      dharma_name: signupDharmaName.trim(),
      birth_date: signupBirthDate.trim(),
      lunar_solar: signupLunarSolar,
      address: signupAddress.trim(),
      family_memo: signupFamilyMemo.trim(),
      role: 'believer',
      parent_code: referralCode || '33065540',
      bank_name: '',
      bank_account: '',
      account_holder: '',
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: {},
      created_at: new Date().toISOString(),
    }

    setMembers((prev) => [newMember, ...prev])
    setCurrentUserCode(newMember.code)
    try {
      localStorage.setItem('sowonpray_remember_login', 'true')
      localStorage.setItem('sowonpray_saved_login_id', formattedPhone)
      localStorage.setItem('sowonpray_saved_login_pw', finalPw)
      setRememberLogin(true)
      setLoginIdInput(formattedPhone)
      setLoginPwInput(finalPw)
      setSavedLoginAccounts((prev) => {
        const filtered = (prev || []).filter((acc) => acc.code !== newMember.code)
        const updated = [{ code: newMember.code, name: newMember.name, phone: formattedPhone, pw: finalPw }, ...filtered]
        try {
          localStorage.setItem('sowonpray_saved_accounts_v2', JSON.stringify(updated))
        } catch (err) {}
        return updated
      })
    } catch (e) {}
    if (supabase) {
      supabase.from('members').upsert([newMember], { onConflict: 'code' }).then()
    }
    playSingingBowlSound()
    showToast(`🎉 환영합니다, ${newMember.name} 불자님! 계정(비번 ${finalPw})이 자동 기억되어 로그인되었습니다.`)
    setActiveTab('home')
  }

  // 💬 카카오 1초 원클릭 자동 회원가입 & 로그인 핸들러 (카카오 공식 OAuth 인증)
  const handleKakaoAuthLogin = () => {
    // 대표님이 등록하신 JavaScript 키와 100% 일치
    const KAKAO_CLIENT_ID = '6e9a618a3862f884e3eece4bb6550922'
    const redirectUri = 'https://sowonpray.vercel.app'

    // 카카오 공식 인증창으로 즉시 이동
    const kakaoAuthUrl = `https://kauth.kakao.com/oauth/authorize?client_id=${KAKAO_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`
    window.location.href = kakaoAuthUrl
  }

  // 내 정보(기본정보 + 사찰 축원 확장정보 + 정산계좌) 저장 핸들러
  const handleSaveProfile = (e) => {
    e.preventDefault()
    if (!currentUser) return
    const updatedMember = {
      ...currentUser,
      name: profileForm.name.trim() || currentUser.name,
      password_pin: profileForm.password_pin.trim() || currentUser.password_pin,
      dharma_name: profileForm.dharma_name.trim(),
      birth_date: profileForm.birth_date.trim(),
      lunar_solar: profileForm.lunar_solar,
      address: profileForm.address.trim(),
      family_memo: profileForm.family_memo.trim(),
      bank_name: profileForm.bank_name.trim(),
      bank_account: profileForm.bank_account.trim(),
      account_holder: profileForm.account_holder.trim(),
    }
    setMembers((prev) =>
      prev.map((m) => (m.code === currentUser.code ? updatedMember : m))
    )
    if (supabase) {
      supabase.from('members').upsert([updatedMember], { onConflict: 'code' }).then()
    }
    // 비밀번호가 변경되었을 때 로컬 저장 비밀번호도 함께 즉시 자동 기억 동기화
    if (profileForm.password_pin.trim()) {
      const nextPw = profileForm.password_pin.trim()
      const nextId = currentUser.phone || currentUser.code
      try {
        localStorage.setItem('sowonpray_remember_login', 'true')
        localStorage.setItem('sowonpray_saved_login_pw', nextPw)
        if (nextId) {
          localStorage.setItem('sowonpray_saved_login_id', nextId)
          setLoginIdInput(nextId)
        }
        setRememberLogin(true)
        setLoginPwInput(nextPw)
        setSavedLoginAccounts((prev) => {
          const exists = (prev || []).some((acc) => acc.code === currentUser.code)
          const updated = exists
            ? (prev || []).map((acc) =>
                acc.code === currentUser.code ? { ...acc, name: updatedMember.name, phone: nextId, pw: nextPw } : acc
              )
            : [{ code: currentUser.code, name: updatedMember.name, phone: nextId, pw: nextPw }, ...(prev || [])]
          try {
            localStorage.setItem('sowonpray_saved_accounts_v2', JSON.stringify(updated))
          } catch (e) {}
          return updated
        })
      } catch (e) {}
    }
    playSingingBowlSound()
    setIsProfileEditOpen(false)
    showToast('✅ 내 계정 및 사찰 축원 상세정보가 안전하게 저장되었습니다.')
  }

  // 1일 1소원등 터치 상호작용 (점등 중이면 축원 안내, 미점등이면 발원문 폼으로 부드러운 스크롤 이동)
  const handleLanternClick = () => {
    playSingingBowlSound()
    if (isLanternLit) {
      setAlreadyLitModalData({
        believer_name: lanternData?.believer_name || wishName.trim() || '불자',
        believer_phone: lanternData?.believer_phone || wishPhone.trim() || '',
        wish_category: lanternData?.wish_category || wishCategory || '가족건강',
        wish_text:
          lanternData?.wish_text ||
          '우리 가족 모두 건강하고 화목과 평안이 늘 함께하기를 발원합니다.',
        sasi_date_key: lanternData?.sasi_date_key || computeSasiSchedule(lanternData?.lit_at || Date.now()).sasiDateKey,
        streak: userLanternStats.streak,
        total_count: userLanternStats.totalCount,
      })
    } else {
      showToast('🙏 아래 발원문을 접수하시면 오늘 대웅전 소원등이 환하게 밝혀집니다.')
      const formEl = document.getElementById('lantern-prayer-form')
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  // 기원 분야 변경 시 정통 예시 발원문 연동 핸들러
  const handleSelectWishCategory = (cat) => {
    const prevTemplate = PRAYER_CATEGORY_TEMPLATES[wishCategory]
    setWishCategory(cat)
    // 사용자가 직접 작성한 고유 내용이 아니거나(비어있거나 기존 예시문 템플릿 중 하나였던 경우), 새 카테고리 예시문으로 자동 전환하여 바로 수정해서 쓸 수 있게 함!
    const allTemplates = Object.values(PRAYER_CATEGORY_TEMPLATES)
    if (
      !wishText.trim() ||
      wishText.trim() === prevTemplate ||
      allTemplates.includes(wishText.trim())
    ) {
      setWishText(PRAYER_CATEGORY_TEMPLATES[cat] || '')
    }
  }

  // 🪷 [모바일/PC 공용] 프리미엄 불사·위패 종목 선택 전용 바텀시트/모달
  const renderBulsaCategorySheet = () => (
    <BulsaCategorySheet
      isOpen={showBulsaCategorySheet}
      wishCategory={wishCategory}
      onSelectCategory={handleSelectWishCategory}
      onClose={() => setShowBulsaCategorySheet(false)}
    />
  )

  // 소원등 점등 및 대웅전 축원 접수 핸들러 (7일간 대웅전 점등 유지)
  // 💳 [토스페이먼츠 공식 테스트 결제창 연동] 종목별 기본 보시금 매핑
  const CATEGORY_DEFAULT_AMOUNT = {
    '대웅전 공양미/불전시주': 30000,
    '대웅전 1년 인등(가족등)': 100000,
    '100일 소원성취 특별기도': 100000,
    '49재/천도재/기일제사': 300000,
    '생전예수재(황금위패)': 500000,
    '조상영구위패(흑색)': 500000,
    '삼성각 소원기와불사': 30000,
    '삼성각 기둥·단청불사': 300000,
    '삼성각 영구축원명패': 500000,
    '기타 특별기도 상담': 50000,
  }
  const [tossPayMethod, setTossPayMethod] = useState('카드') // '카드'(카카오페이·간편결제 포함) | '계좌이체' | '가상계좌'
  const [showTossCheckoutModal, setShowTossCheckoutModal] = useState(false)
  const [showAllRecentLanterns, setShowAllRecentLanterns] = useState(false)
  const [tossSelectedEasyPay, setTossSelectedEasyPay] = useState('카카오페이') // 간편결제 / 카드사 선택
  const [tossInstallment, setTossInstallment] = useState('일시불') // 할부 개월
  const [tossBank, setTossBank] = useState('NH농협은행')
  const [tossAgreed, setTossAgreed] = useState(true)
  const [customPayAmount, setCustomPayAmount] = useState(10000)
  useEffect(() => {
    setCustomPayAmount(10000)
  }, [wishCategory])

  // 토스페이먼츠 결제 성공 리다이렉트(?paymentKey=...&orderId=...&amount=...) 자동 수납·축원·정산 처리
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const paymentKey = params.get('paymentKey')
    const orderId = params.get('orderId')
    const amount = Number(params.get('amount') || 0)
    if (!paymentKey || !orderId || !amount) return
    try {
      const pendingRaw = sessionStorage.getItem('sowonsa_toss_pending_order')
      const pending = pendingRaw ? JSON.parse(pendingRaw) : {}
      sessionStorage.removeItem('sowonsa_toss_pending_order')
      const bName = pending.believer_name || '불자님'
      const bPhone = pending.believer_phone || '010-0000-0000'
      const bCat = pending.wish_category || '대웅전 1년 인등(가족등)'
      const bText = pending.wish_text || '가정의 평안과 소원성취를 발원합니다.'
      const writerCode = pending.member_code || extractPhone8Code(bPhone) || '00000000'
      const agentCode = pending.agent_code || '33065540'
      const paidPrayer = {
        id: 'p-toss-' + Date.now(),
        member_code: writerCode,
        believer_name: bName,
        wish_target: pending.wish_target || '본인',
        believer_phone: bPhone,
        agent_code: agentCode,
        wish_category: bCat,
        wish_text: bText,
        amount,
        payment_status: 'paid',
        status: 'prayed',
        prayed_at: `💳 토스페이먼츠 결제완납 (${amount.toLocaleString()}원) · 대웅전 축원 등재`,
        created_at: new Date().toISOString(),
      }
      setPrayers((prev) => [paidPrayer, ...prev])
      const templeShare = Math.round(amount * 0.5)
      const newSettlement = {
        id: 'st-toss-' + Date.now(),
        believer_code: writerCode,
        believer_name: bName,
        item_name: `[온라인결제] ${bCat}`,
        amount,
        temple_share: templeShare,
        agent_code: agentCode,
        agent_name: '김철수 총괄본부',
        agent_share: amount - templeShare,
        head_code: null,
        head_name: null,
        head_override_share: 0,
        master_override_share: 0,
        status: 'completed',
        created_at: new Date().toISOString().slice(0, 10),
      }
      setSettlements((prev) => [newSettlement, ...prev])
      showToast(`🎉 [${bName}] ${bCat} (${amount.toLocaleString()}원) 결제가 완료되어 대웅전 축원 명부 및 정산원장에 자동 등재되었습니다!`)
    } catch (e) {}
    window.history.replaceState({}, '', window.location.pathname)
  }, [])

  const handleTossTestPayment = () => {
    const effectiveName = wishName.trim() || currentUser?.name || '홍길동 불자'
    const effectivePhone = wishPhone.trim() || currentUser?.phone || '010-1234-5678'
    if (!wishName.trim()) setWishName(effectiveName)
    if (!wishPhone.trim()) setWishPhone(effectivePhone)
    setShowTossCheckoutModal(true)
  }

  const handleConfirmTossSimulatedPayment = () => {
    const effectiveName = wishName.trim() || currentUser?.name || '홍길동 불자'
    const effectivePhone = wishPhone.trim() || currentUser?.phone || '010-1234-5678'
    const amount = Math.max(1000, Number(customPayAmount) || 100000)
    const finalTarget = wishTarget.trim()
    const formattedBelieverName =
      finalTarget && finalTarget !== '본인'
        ? `${effectiveName} (대상: ${finalTarget})`
        : effectiveName
    const bCat = wishCategory || '대웅전 1년 인등(가족등)'
    const finalWishText =
      wishText.trim() ||
      PRAYER_CATEGORY_TEMPLATES[bCat] ||
      '우리 가족 모두 건강하고 뜻하는 일마다 밝게 풀리기를 발원합니다.'
    const writerCode = currentUser?.code || extractPhone8Code(effectivePhone) || '12345678'
    const matchedMember = members.find((m) => m.code === writerCode)
    const assignedAgentCode = currentUser?.parent_code || matchedMember?.parent_code || referralCode || '33065540'
    const methodDetail =
      tossPayMethod === '카드'
        ? `${tossSelectedEasyPay} (${tossInstallment})`
        : tossPayMethod === '계좌이체'
        ? `${tossBank} 실시간 이체`
        : `${tossBank} 가상계좌 발급완료`

    playSingingBowlSound()
    const paidPrayer = {
      id: 'p-toss-' + Date.now(),
      member_code: writerCode,
      believer_name: formattedBelieverName,
      wish_target: finalTarget || '본인',
      believer_phone: effectivePhone,
      agent_code: assignedAgentCode,
      wish_category: bCat,
      wish_text: finalWishText,
      amount,
      payment_status: 'paid',
      status: 'prayed',
      prayed_at: `💳 토스결제 완납 [${methodDetail} · ${amount.toLocaleString()}원] · 대웅전 축원 등재`,
      created_at: new Date().toISOString(),
    }
    setPrayers((prev) => [paidPrayer, ...prev])

    const templeShare = Math.round(amount * 0.5)
    const newSettlement = {
      id: 'st-toss-' + Date.now(),
      believer_code: writerCode,
      believer_name: formattedBelieverName,
      item_name: `[${methodDetail}] ${bCat}`,
      amount,
      temple_share: templeShare,
      agent_code: assignedAgentCode,
      agent_name: '김철수 총괄본부',
      agent_share: amount - templeShare,
      head_code: null,
      head_name: null,
      head_override_share: 0,
      master_override_share: 0,
      status: 'completed',
      created_at: new Date().toISOString().slice(0, 10),
    }
    setSettlements((prev) => [newSettlement, ...prev])
    setShowTossCheckoutModal(false)
    showToast(`🎉 [${formattedBelieverName}] ${methodDetail} ${amount.toLocaleString()}원 결제가 완료되어 대웅전 축원 명부 및 정산원장에 즉시 등재되었습니다!`)
  }
  // 임시 접수 대기 데이터 보관 (1번 접수 버튼 클릭 시에는 팝업만 띄우고, [합장하며 확인] 클릭 시에만 DB 및 문자 발송 실행)
  const pendingPrayerDraftRef = useRef(null)
  const [alreadyLitModalData, setAlreadyLitModalData] = useState(null)
  const [hoehangModalData, setHoehangModalData] = useState(null)

  const handlePrayerSubmit = (e) => {
    e.preventDefault()
    if (!wishName.trim() || !wishPhone.trim()) {
      showToast('성함과 연락처를 입력해 주세요.')
      return
    }

    const isPaidBulsaCategory =
      (wishCategory || '').includes('위패') ||
      (wishCategory || '').includes('생전예수재') ||
      (wishCategory || '').includes('삼성각') ||
      (wishCategory || '').includes('기와') ||
      (wishCategory || '').includes('단청') ||
      (wishCategory || '').includes('명패') ||
      (wishCategory || '').includes('인등') ||
      (wishCategory || '').includes('100일') ||
      (wishCategory || '').includes('49재') ||
      (wishCategory || '').includes('천도재') ||
      (wishCategory || '').includes('공양미')

    // 🔥 [1일 소원등 중복 점등 방지] 미점등 회원은 그대로 진행하고, 현재 사시예불 회차에 이미 점등 중인 회원은 중복 등록 없이 '점등 중' 안내 메시지 표시
    if (activeTab === 'lantern' && !isPaidBulsaCategory) {
      const inputPhoneClean = wishPhone.replace(/[^0-9]/g, '')
      const inputNameClean = wishName.trim()

      // 1) 현재 기기에 유효하게 점등 중인 소원등(expire_at > Date.now())과 일치하는지 확인
      const lanternPhoneClean = (lanternData?.believer_phone || '').replace(/[^0-9]/g, '')
      const isSameAsActiveLantern =
        isLanternLit &&
        lanternData &&
        lanternData.expire_at > Date.now() &&
        ((inputPhoneClean && lanternPhoneClean && inputPhoneClean === lanternPhoneClean) ||
          (inputNameClean && (lanternData.believer_name || '').includes(inputNameClean)))

      // 2) 장부(prayers)에 아직 회향 시각(오전 11시)이 지나지 않은 1일 소원등이 있는지 확인
      const existingActiveCyclePrayer = prayers.find((p) => {
        if (!p || !p.created_at) return false
        const pTime = new Date(p.created_at).getTime()
        if (isNaN(pTime)) return false
        const pCat = p.wish_category || ''
        if (
          pCat.includes('위패') ||
          pCat.includes('생전예수재') ||
          pCat.includes('삼성각') ||
          pCat.includes('기와') ||
          pCat.includes('단청') ||
          pCat.includes('명패') ||
          pCat.includes('인등') ||
          pCat.includes('100일') ||
          pCat.includes('49재') ||
          pCat.includes('천도재') ||
          pCat.includes('공양미')
        ) {
          return false
        }
        const pSchedule = computeSasiSchedule(pTime)
        if (pSchedule.expireAt <= Date.now()) return false
        const pPhone = (p.believer_phone || '').replace(/[^0-9]/g, '')
        return (
          (inputPhoneClean && pPhone && inputPhoneClean === pPhone) ||
          (inputNameClean && (p.believer_name || '').includes(inputNameClean))
        )
      })

      if (isSameAsActiveLantern || existingActiveCyclePrayer) {
        playSingingBowlSound()
        const activeRecord = existingActiveCyclePrayer || lanternData
        const activeLitTime = activeRecord?.created_at
          ? new Date(activeRecord.created_at).getTime()
          : activeRecord?.lit_at || Date.now()
        const activeSchedule = computeSasiSchedule(activeLitTime)
        setAlreadyLitModalData({
          believer_name: activeRecord?.believer_name || inputNameClean,
          believer_phone: activeRecord?.believer_phone || wishPhone.trim(),
          wish_category: activeRecord?.wish_category || wishCategory || '가족건강',
          wish_text:
            activeRecord?.wish_text ||
            wishText.trim() ||
            PRAYER_CATEGORY_TEMPLATES[wishCategory] ||
            '온 가족 무병장수와 소원성취를 발원합니다.',
          sasi_date_key: activeRecord?.sasi_date_key || activeSchedule.sasiDateKey,
          streak: userLanternStats.streak,
          total_count: userLanternStats.totalCount,
        })
        return
      }
    }

    const finalTarget = wishTarget.trim()
    const formattedBelieverName =
      finalTarget && finalTarget !== '본인'
        ? `${wishName.trim()} (대상: ${finalTarget})`
        : wishName.trim()

    // 소원 발원문을 직접 쓰지 않고 비워둔 경우, 선택된 기원 분야의 정통 예시 발원문으로 자동 준비
    const finalWishText =
      wishText.trim() ||
      PRAYER_CATEGORY_TEMPLATES[wishCategory] ||
      '우리 가족 올 한 해 무병장수하고 하는 일마다 순조롭게 풀리기를 발원합니다.'

    playSingingBowlSound()

    // 1단계: 아직 DB 저장이나 문자 발송을 하지 않고 대기(Draft) 상태만 생성 후 확인 모달 오픈
    pendingPrayerDraftRef.current = {
      wishNameClean: wishName.trim(),
      wishPhoneClean: wishPhone.trim(),
      wishBirthDateClean: (wishBirthDate || '').trim(),
      wishLunarSolarClean: wishLunarSolar || '음력',
      finalTarget,
      formattedBelieverName,
      wishCategory,
      finalWishText,
      isPaidPrayer: isPaidBulsaCategory,
      committed: false,
    }

    setShowSuccessModal(true)
  }

  // 2단계-A: [합장하며 확인] (또는 카톡 공유) 클릭 시 비로소 장부/DB 정식 등록 및 종무소·신도 문자 알람 발송
  const handleConfirmSubmittedPrayer = ({ closeModal = true } = {}) => {
    const draft = pendingPrayerDraftRef.current
    if (draft && !draft.committed) {
      draft.committed = true

      const {
        wishNameClean,
        wishPhoneClean,
        wishBirthDateClean,
        wishLunarSolarClean,
        finalTarget,
        formattedBelieverName,
        wishCategory: cat,
        finalWishText,
        isPaidPrayer: paidFlag,
      } = draft

      const effectiveBirth = wishBirthDateClean || currentUser?.birth_date || ''
      const effectiveLunarSolar = wishLunarSolarClean || currentUser?.lunar_solar || '음력'
      const ganjiResult = computeZodiacAndGanji(effectiveBirth)
      const effectiveGanji = ganjiResult?.label ? `${ganjiResult.label} · ${effectiveLunarSolar}` : ''

      const now = Date.now()
      const schedule = computeSasiSchedule(now)
      const sasiInfo = getSasiDisplayInfo(schedule.sasiDateKey)

      // 사시예불 회차(sasiDateKey) 기준 정확한 연속 정진 일수 계산 (하루에 여러 번 올라가지 않음)
      const nextStreak = previewNextStreakCount(
        schedule.sasiDateKey,
        schedule.prevSasiDateKey
      )
      const nextTotal = (userLanternStats.totalCount || 0) + 1
      const writerCode = currentUser?.code || extractPhone8Code(wishPhoneClean)
      setLanternStreak(nextStreak)
      try {
        if (writerCode) {
          localStorage.setItem(
            `sowonsa_streak_${writerCode}`,
            JSON.stringify({ count: nextStreak, lastSasiDateKey: schedule.sasiDateKey, total_count: nextTotal })
          )
        }
        localStorage.removeItem('sowonsa_lantern_streak_v2')
        localStorage.removeItem('sowonsa_lantern_streak')
      } catch (e) {}

      const newLanternInfo = {
        member_code: writerCode,
        believer_name: formattedBelieverName,
        wish_target: finalTarget || '본인',
        believer_phone: wishPhoneClean,
        birth_date: effectiveBirth,
        lunar_solar: effectiveLunarSolar,
        ganji: effectiveGanji,
        wish_category: cat,
        wish_text: finalWishText,
        lit_at: now,
        expire_at: schedule.expireAt,
        sasi_date_key: schedule.sasiDateKey,
        streak: nextStreak,
        total_count: nextTotal,
      }
      try {
        localStorage.setItem('sowonsa_7day_lantern', JSON.stringify(newLanternInfo))
      } catch (err) {}
      setLanternData(newLanternInfo)

      const matchedMember = members.find((m) => m.code === writerCode)
      const assignedAgentCode =
        currentUser?.parent_code || matchedMember?.parent_code || referralCode || '33065540'

      const newPrayer = {
        id: 'p-' + Date.now(),
        member_code: writerCode,
        believer_name: formattedBelieverName,
        wish_target: finalTarget || '본인',
        believer_phone: wishPhoneClean,
        birth_date: effectiveBirth,
        lunar_solar: effectiveLunarSolar,
        ganji: effectiveGanji,
        agent_code: assignedAgentCode,
        wish_category: cat,
        wish_text: finalWishText,
        status:
          cat.includes('위패') ||
          cat.includes('삼성각') ||
          cat.includes('49재') ||
          cat.includes('천도재') ||
          cat.includes('기일') ||
          cat.includes('생전예수재')
            ? 'consulting'
            : 'prayed',
        prayed_at:
          cat.includes('위패') ||
          cat.includes('삼성각') ||
          cat.includes('49재') ||
          cat.includes('천도재') ||
          cat.includes('기일') ||
          cat.includes('생전예수재')
            ? '종무소 49재·위패 불사 우선 상담 배정됨'
            : `${sasiInfo.shortLabel} 축원 배정완료`,
        created_at: new Date().toISOString(),
      }

      setPrayers((prev) => [newPrayer, ...prev])
      setLatestSubmittedPrayerId(newPrayer.id)

      // Supabase 클라우드 실시간 정식 저장
      if (supabase) {
        supabase
          .from('prayers')
          .insert([
            {
              temple_id: DEFAULT_TEMPLE_ID,
              member_code: writerCode,
              agent_code: assignedAgentCode,
              believer_name: formattedBelieverName,
              believer_phone: wishPhoneClean,
              wish_category: cat,
              wish_text: finalWishText,
              status: newPrayer.status,
              prayed_at: newPrayer.prayed_at,
            },
          ])
          .select('id')
          .single()
          .then(({ data }) => {
            if (data?.id) {
              setPrayers((prev) =>
                prev.map((p) => (p.id === newPrayer.id ? { ...p, db_id: data.id } : p))
              )
            }
          })
          .catch(() => {})
      }

      // 신규 신청자 전산 자동 등록 처리 (신규 불자 DB 등재)
      const cleanPrayerPhone = wishPhoneClean.replace(/[^0-9]/g, '')
      const prayerCode8 = extractPhone8Code(cleanPrayerPhone)
      const existingPrayerMember = members.find((m) => m.code === prayerCode8)
      const { name: parsedName, dharmaName: parsedDharma } = parseNameAndDharmaName(wishNameClean)
      const isBulsa = Boolean(paidFlag || cat.includes('49재') || cat.includes('위패') || cat.includes('천도재'))
      const referrerCode = assignedAgentCode && assignedAgentCode !== prayerCode8 ? assignedAgentCode : null

      const formattedBirth = effectiveBirth ? (effectiveBirth.length === 4 ? `${effectiveBirth}-01-01` : effectiveBirth) : ''

      // 🏦 공덕 적립은 서버 장부(grant_merit) 단일 통로로만 처리한다!
      // 1) 신규 가입 불자의 첫 점등 시: 소원등(1,000) + 신규회원공덕(5,000) + 추천인 인연전달(5,000)
      // 2) 기존 회원의 점등 시: 오직 소원등 점등(1,000)만 적립 (신규회원/추천인 공덕 절대 제외)
      const grantNewBelieverLanternBundle = async (memberCode) => {
        if (!isBulsa) {
          await grantMeritFor('lantern', memberCode)
          const recRes = await grantMeritFor('inyeon_receiver', memberCode)
          if (recRes && recRes.earned > 0 && referrerCode) {
            await grantMeritFor('inyeon_giver', referrerCode, memberCode)
          }
          // 🌟 신규 회원 로컬 스토리지 및 todayLedger 즉시 선제 반영 (화면 깜빡임/지연 0% 방지)
          const tKey = getTodayDateKey()
          const p = getActiveMeritPolicy()
          const lPts = Number(p?.lantern_points) || 300
          const rPts = Number(p?.inyeon_receiver_points) || 1000
          try {
            localStorage.setItem(`sowon_daily_merit_lantern_${memberCode}_${tKey}`, String(lPts))
            localStorage.setItem(`sowon_daily_merit_inyeon_receiver_${memberCode}_${tKey}`, String(rPts))
          } catch (e) {}
          setTodayLedger((prev) => ({
            ...prev,
            lantern: Math.max(Number(prev.lantern) || 0, lPts),
            inyeon_receiver: Math.max(Number(prev.inyeon_receiver) || 0, rPts),
            inyeon_receiver_count: Math.max(Number(prev.inyeon_receiver_count) || 0, 1),
          }))
          setLanternDailyVersion((v) => v + 1)
        }
      }

      let isNewBelieverBundleApplied = false
      if (!existingPrayerMember) {
        if (!isBulsa) isNewBelieverBundleApplied = true
        const isBulsaReg = isBulsa
        const newBeliever = {
          code: prayerCode8,
          phone: formatPhone11(wishPhoneClean),
          password_pin: '0000',
          name: parsedName,
          dharma_name: parsedDharma,
          birth_date: formattedBirth,
          lunar_solar: effectiveLunarSolar,
          address: '',
          family_memo: isBulsaReg
            ? `불사안내(${cat}) 상담 신청으로 전산 자동 등록됨`
            : `대웅전 소원등(${cat}) 신청으로 전산 자동 등록됨`,
          role: 'believer',
          parent_code: assignedAgentCode,
          bank_name: '',
          bank_account: '',
          account_holder: '',
          merit_count: 0,
          believers_count: 0,
          wipae_count: 0,
          extra_data: { registered_via: isBulsaReg ? 'bulsa_consultation' : 'wish_lantern' },
          created_at: new Date().toISOString(),
        }
        setMembers((prev) => [newBeliever, ...prev])
        try {
          localStorage.setItem('sowonpray_remember_login', 'true')
          localStorage.setItem('sowonpray_saved_login_id', newBeliever.phone)
          localStorage.setItem('sowonpray_saved_login_pw', '0000')
          setRememberLogin(true)
          setLoginIdInput(newBeliever.phone)
          setLoginPwInput('0000')
        } catch (e) {}
        setLanternDailyVersion((v) => v + 1)
        ;(async () => {
          if (supabase) {
            await supabase.from('members').upsert([newBeliever], { onConflict: 'code', ignoreDuplicates: true })
          }
          await grantNewBelieverLanternBundle(newBeliever.code)
        })().catch((err) => console.error('merit bundle error:', err))
      } else {
        const needsBirthUpdate = !existingPrayerMember.birth_date && formattedBirth
        const updatedMember = {
          ...existingPrayerMember,
          dharma_name: (!existingPrayerMember.dharma_name && parsedDharma) ? parsedDharma : existingPrayerMember.dharma_name,
          birth_date: needsBirthUpdate ? formattedBirth : existingPrayerMember.birth_date,
          lunar_solar: needsBirthUpdate ? effectiveLunarSolar : (existingPrayerMember.lunar_solar || '음력'),
        }
        setMembers((prev) =>
          prev.map((m) => (m.code === existingPrayerMember.code ? updatedMember : m))
        )
        setLanternDailyVersion((v) => v + 1)
        if (supabase) {
          const updatePayload = { dharma_name: updatedMember.dharma_name }
          if (needsBirthUpdate) {
            updatePayload.birth_date = formattedBirth
            updatePayload.lunar_solar = effectiveLunarSolar
          }
          supabase.from('members').update(updatePayload).eq('code', existingPrayerMember.code).then()
        }
        // 🌟 신규 가입 후 첫 점등인 불자와 기존 회원의 점등을 명확히 구분
        if (!isBulsa) {
          const isMasterOrAdmin =
            existingPrayerMember.role === 'master' ||
            existingPrayerMember.role === 'agent' ||
            existingPrayerMember.role === 'temple_admin' ||
            existingPrayerMember.code === '33065540' ||
            existingPrayerMember.code === '55570267'

          // 오늘(KST) 가입한 신규 일반 불자이거나 아직 공덕이 0점인 신규 등록 불자인 경우 신규회원 공덕(5,000) 번들 적립
          const userCreatedAt = existingPrayerMember.created_at ? new Date(existingPrayerMember.created_at) : null
          let isNewUserToday = false
          if (!isMasterOrAdmin && userCreatedAt && !isNaN(userCreatedAt.getTime())) {
            isNewUserToday = getKoreaTime(userCreatedAt).dateKey === getTodayDateKey()
          }

          if (!isMasterOrAdmin && (isNewUserToday || (existingPrayerMember.merit_count || 0) === 0)) {
            // 회원가입 후 첫 소원등을 켠 신규 불자님: 소원등 + 신규회원공덕 + 추천인 공덕 번들 적립
            isNewBelieverBundleApplied = true
            grantNewBelieverLanternBundle(existingPrayerMember.code).catch((err) => console.error('new believer bundle error:', err))
          } else {
            // 기존 회원의 정기 점등: 오직 소원등 점등 공덕(현재 300 공덕)만 적립!
            grantMeritFor('lantern', existingPrayerMember.code).catch((err) => console.error('lantern merit error:', err))
          }
        }
      }

      // 신규 신청자가 비로그인 상태이거나 본인 계정이 아닌 경우 본인 계정으로 즉시 자동 로그인 처리
      if (!currentUserCode || currentUserCode !== prayerCode8) {
        setCurrentUserCode(prayerCode8)
        try {
          localStorage.setItem('sowonpray_current_user_v3', prayerCode8)
        } catch (e) {}
      }

      // 담당 포교사 인연 신도수 업데이트
      setMembers((prev) =>
        prev.map((m) =>
          m.code === assignedAgentCode
            ? { ...m, believers_count: (m.believers_count || 0) + 1 }
            : m
        )
      )

      // 🔔 [합장하며 확인] 시점에 종무소(010-4912-1083) 및 신청 신도님 휴대폰으로 접수 안내 문자·알림톡 자동 발송
      notifyPrayerSubmission({
        believerName: formattedBelieverName,
        believerPhone: wishPhoneClean,
        category: cat,
        wishText: finalWishText,
        isPaidPrayer: paidFlag,
      }).catch(() => {})

      setWishText(PRAYER_CATEGORY_TEMPLATES[cat] || '')
      setWishTarget('')

      const isWipaeToast = (cat || '').includes('위패') || (cat || '').includes('생전예수재')
      const isSamseongToast =
        (cat || '').includes('삼성각') ||
        (cat || '').includes('기와') ||
        (cat || '').includes('단청') ||
        (cat || '').includes('명패')
      const isIndeungToast = (cat || '').includes('인등')
      const toastMsg = isWipaeToast
        ? '🏛️ [영구 위패 봉안 불사]가 정식 접수되어 종무소로 알림이 전송되었습니다.'
        : isSamseongToast
        ? '🏔️ [삼성각 성전 건립 불사] 동참이 정식 접수되어 종무소로 알림이 전송되었습니다.'
        : isIndeungToast
        ? '🪔 [대웅전 1년 인등 불사]가 정식 접수되어 종무소로 알림이 전송되었습니다.'
        : isNewBelieverBundleApplied && referrerCode
        ? `🙏 소원등 점등 완료! (+${(Number(meritPolicy?.lantern_points) || 300).toLocaleString()} 공덕)\n🌸 복덕 인연 맞이 (+${(Number(meritPolicy?.inyeon_receiver_points) || 1000).toLocaleString()} 공덕)가 함께 적립되었습니다!`
        : `🙏 소원등 점등 완료! (+${(Number(meritPolicy?.lantern_points) || 300).toLocaleString()} 공덕 적립) 사시예불 축원 명부에 등재되었습니다.\n💛 사시예불 회향 후 카카오 알림톡으로 안내드립니다.`
      showToast(toastMsg, 5000)
    }

    if (closeModal) {
      const wasPaidBulsa = Boolean(draft?.isPaidPrayer)
      pendingPrayerDraftRef.current = null
      setShowSuccessModal(false)
      if (!wasPaidBulsa) {
        setActiveTab('lantern')
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }, 80)
      }
    }
  }

  // 2단계-B: [접수 취소] 또는 X 클릭 시 아무런 DB 등록/문자 발송 없이 깔끔하게 창만 닫기
  const handleCancelSubmittedPrayer = () => {
    const draft = pendingPrayerDraftRef.current
    if (draft && draft.committed) {
      // 이미 카톡 공유 등으로 접수 완료된 경우 취소가 아니라 정상 닫기만 처리
      pendingPrayerDraftRef.current = null
      setShowSuccessModal(false)
      return
    }
    pendingPrayerDraftRef.current = null
    setShowSuccessModal(false)
    showToast('접수가 취소되었습니다.')
  }

  // 전날 도량 방문 & 차담·사찰 공양(식사) 사전 예약 1단계: 입력 검증 후 예약 확인 모달 오픈 (아직 DB 저장/문자 발송 안 함)
  const handleVisitSubmit = (e) => {
    e.preventDefault()
    const exactHeadcount = Math.max(1, Number(visitHeadcount) || 1)
    if (!wishName.trim() || !wishPhone.trim() || !visitDate) {
      showToast('방문자 성함과 연락처, 방문 예정일을 확인해 주세요.')
      return
    }
    const writerCode = currentUser?.code || extractPhone8Code(wishPhone)
    const matchedMember = members.find((m) => m.code === writerCode)
    const assignedAgentCode = currentUser?.parent_code || matchedMember?.parent_code || referralCode || '33065540'
    const finalMemo =
      visitMemo.trim() ||
      `방문 인원 총 ${exactHeadcount}명 도량 참배 및 따뜻한 차담 예약입니다.`

    playSingingBowlSound()
    setVisitHeadcount(exactHeadcount)

    pendingVisitDraftRef.current = {
      visitorName: wishName.trim(),
      visitorPhone: wishPhone.trim(),
      visitDate,
      visitTime,
      exactHeadcount,
      visitPurpose,
      memo: finalMemo,
      writerCode,
      assignedAgentCode,
      committed: false,
    }

    setShowVisitSuccessModal(true)
  }

  // 방문 예약 2단계-A: [합장하며 예약 확인] (또는 카톡 공유 / 종무소 문자 전송) 클릭 시 장부/DB 정식 등록 및 알림 발송
  const handleConfirmSubmittedVisit = ({ closeModal = true } = {}) => {
    const draft = pendingVisitDraftRef.current
    if (draft && !draft.committed) {
      draft.committed = true

      const {
        visitorName,
        visitorPhone,
        visitDate: vDate,
        visitTime: vTime,
        exactHeadcount,
        visitPurpose: vPurpose,
        memo,
        writerCode,
        assignedAgentCode,
      } = draft

      const newVisit = {
        id: 'v-' + Date.now(),
        member_code: writerCode,
        visitor_name: visitorName,
        visitor_phone: visitorPhone,
        agent_code: assignedAgentCode,
        visit_date: vDate,
        visit_time: vTime,
        headcount: exactHeadcount,
        visit_purpose: vPurpose,
        memo,
        status: 'reserved',
        created_at: '방금 전',
      }

      setVisits((prev) => [newVisit, ...prev])

      // Supabase 클라우드 실시간 저장
      if (supabase) {
        supabase
          .from('visits')
          .insert([
            {
              temple_id: DEFAULT_TEMPLE_ID,
              member_code: writerCode,
              agent_code: assignedAgentCode,
              visitor_name: visitorName,
              visitor_phone: visitorPhone,
              visit_date: vDate,
              visit_time: vTime,
              headcount: exactHeadcount,
              visit_purpose: vPurpose,
              memo,
              status: 'reserved',
            },
          ])
          .then()
      }

      // 신규 방문자 전산 자동 등록 처리 (신규 불자 DB 등재)
      const cleanVisitPhone = visitorPhone.replace(/[^0-9]/g, '')
      const visitCode8 = extractPhone8Code(cleanVisitPhone)
      const existingVisitMember = members.find((m) => m.code === visitCode8)
      const { name: parsedVisitorName, dharmaName: parsedVisitorDharma } = parseNameAndDharmaName(visitorName)

      if (!existingVisitMember) {
        const newBeliever = {
          code: visitCode8,
          phone: formatPhone11(visitorPhone),
          password_pin: '0000',
          name: parsedVisitorName,
          dharma_name: parsedVisitorDharma,
          birth_date: '',
          lunar_solar: '음력',
          address: '',
          family_memo: `도량 방문 및 사찰 공양(${exactHeadcount}인분) 예약으로 전산 등록됨 (${vDate})`,
          role: 'believer',
          parent_code: assignedAgentCode,
          bank_name: '',
          bank_account: '',
          account_holder: '',
          merit_count: 0,
          believers_count: 0,
          wipae_count: 0,
          extra_data: { registered_via: 'visit_reservation' },
          created_at: new Date().toISOString(),
        }
        setMembers((prev) => [newBeliever, ...prev])
        try {
          localStorage.setItem('sowonpray_remember_login', 'true')
          localStorage.setItem('sowonpray_saved_login_id', newBeliever.phone)
          localStorage.setItem('sowonpray_saved_login_pw', '0000')
          setRememberLogin(true)
          setLoginIdInput(newBeliever.phone)
          setLoginPwInput('0000')
        } catch (e) {}
        if (supabase) {
          supabase.from('members').upsert([newBeliever], { onConflict: 'code' }).then()
        }
      } else if (!existingVisitMember.dharma_name && parsedVisitorDharma) {
        const updatedMember = { ...existingVisitMember, dharma_name: parsedVisitorDharma }
        setMembers((prev) =>
          prev.map((m) => (m.code === existingVisitMember.code ? updatedMember : m))
        )
        if (supabase) {
          supabase.from('members').upsert([updatedMember], { onConflict: 'code' }).then()
        }
      }

      // 신규 방문 예약자가 비로그인 상태이거나 본인 계정이 아닌 경우 본인 계정으로 즉시 자동 로그인 처리
      if (!currentUserCode || currentUserCode !== visitCode8) {
        setCurrentUserCode(visitCode8)
        try {
          localStorage.setItem('sowonpray_current_user_v3', visitCode8)
        } catch (e) {}
      }

      // 🔔 종무소(010-4912-1083) 및 방문 예약 신도님 휴대폰으로 예약 확인 문자 자동 발송
      notifyVisitReservation({
        visitorName,
        visitorPhone,
        visitDate: vDate,
        visitTime: vTime,
        headcount: exactHeadcount,
        purpose: vPurpose,
        memo,
      }).catch(() => {})

      setVisitMemo('')
      showToast(
        `🍵 [${vDate} ${vTime.split(' ')[0]}] 총 ${exactHeadcount}명 방문 및 사찰 공양(${exactHeadcount}인분) 예약이 정식 접수되었습니다!`
      )
    }

    if (closeModal) {
      pendingVisitDraftRef.current = null
      setShowVisitSuccessModal(false)
    }
  }

  // 방문 예약 2단계-B: [예약 취소] 또는 X 클릭 시 아무런 DB 등록/문자 발송 없이 깔끔하게 창만 닫기
  const handleCancelSubmittedVisit = () => {
    pendingVisitDraftRef.current = null
    setShowVisitSuccessModal(false)
    showToast('방문 예약 접수가 취소되었습니다.')
  }

  // 사경 입력 체크 및 공덕 적립 헬퍼 (본인 계정 공덕 횟수에 누적 및 Supabase 실시간 동기화)
  const currentSutra = SUTRA_LIST[selectedSutraIdx]
  const currentMeritCount = currentUser
    ? (Number(currentUser.merit_count) || 0)
    : (Number(guestMeritCount) || 0)

  const addMerit = (amount = 1) => {
    if (currentUser) {
      // 연속 호출(참배 퇴당 등) 시 React 상태가 아직 갱신되기 전이라도 직전 가산값을 잃지 않도록 최신값 캐시 사용
      const stateCount = Number(currentUser.merit_count) || 0
      const cached = _latestMeritByCode[currentUser.code]
      const baseCount = cached !== undefined && cached > stateCount ? cached : stateCount
      const newCount = baseCount + amount
      _latestMeritByCode[currentUser.code] = newCount
      setMembers((prev) =>
        prev.map((m) =>
          m.code === currentUser.code
            ? { ...m, merit_count: newCount }
            : m
        )
      )
      try {
        localStorage.setItem(`sowonpray_merit_${currentUser.code}`, String(newCount))
      } catch (e) {}

      if (supabase) {
        supabase
          .from('members')
          .update({ merit_count: newCount })
          .eq('code', currentUser.code)
          .then(({ error }) => {
            if (error) console.log('Supabase merit sync note:', error)
          })
      }
    } else {
      const newGuestCount = (Number(guestMeritCount) || 0) + amount
      setGuestMeritCount(newGuestCount)
      try {
        localStorage.setItem('sowonpray_guest_merit', String(newGuestCount))
      } catch (e) {}
    }
  }

  const addSutraMerit = async () => {
    // 한줄사경: 사찰별 정책 단가(기본 300 공덕, 1일 1회) - 거래 장부(grant_merit) 단일 통로
    const userCode = currentUser?.code || 'guest'
    const sutraPts = Number(meritPolicy?.sutra_points) || 300
    if (userCode && userCode !== 'guest') {
      const res = await grantMeritFor('sutra', userCode)
      if (res && res.earned > 0) {
        showToast(`✍️ 한줄사경 원만 회향! (+${Number(res.earned).toLocaleString()} 공덕 적립) 🙏`)
      } else {
        showToast(`✍️ 한줄사경 회향! (오늘 사경 공덕 ${sutraPts.toLocaleString()} 공덕 달성 완료) 🙏`)
      }
    } else {
      showToast('✍️ 한줄사경 정진을 원만 회향하셨습니다 🙏')
    }
    setSutraDailyVersion((v) => v + 1)
  }

  // 🪵 108 목탁멍 완주 회향 (청정 마음 힐링 명상)
  const addMoktakMerit = () => {
    showToast('🎉 제주 소원사 108 목탁 정진을 원만 회향하셨습니다! 마음이 맑아집니다 🙏')
  }

  const handleSutraChange = (val) => {
    setSutraInput(val)
    if (val.trim() === currentSutra.text.trim() && !sutraCompleted) {
      playSingingBowlSound()
      setSutraCompleted(true)
      addSutraMerit()
    }
  }

  // 글자 터치식 사경: 한 번 터치할 때마다 다음 한 어절(또는 글자)씩 목탁 소리와 함께 점등
  const handleTouchStepSutra = () => {
    if (sutraCompleted) return
    playMoktakSound()
    const target = currentSutra.text
    const currentLen = sutraInput.length
    // 공백 포함 다음 2~3글자(또는 한 단어)씩 시원하게 채워지도록 처리
    let nextLen = Math.min(target.length, currentLen + 2)
    while (nextLen < target.length && target[nextLen] === ' ') {
      nextLen++
    }
    const nextVal = target.slice(0, nextLen)
    handleSutraChange(nextVal)
  }

  // 온라인 목탁 & 108 염주 타격 핸들러
  const handleMoktakTap = () => {
    playMoktakSound()
    const next = moktakCount + 1
    setMoktakCount(next)
    if (next % 9 === 0) {
      playSingingBowlSound()
      showToast(`📿 목탁 ${next}타 정진! 마음이 맑아집니다 🙏`)
    }
  }

  // 108 목탁 멍 자동 타격 인터벌 (2.4초 간격 ASMR 힐링)
  useEffect(() => {
    if (!isAutoMoktakOn || !show108MoktakModal || is108Completed) return
    const timer = setInterval(() => {
      handle108MoktakTap()
    }, 2500)
    return () => clearInterval(timer)
  }, [isAutoMoktakOn, show108MoktakModal, is108Completed, moktak108Count])

  // 전용 108 목탁 멍 타격 핸들러 (0ms 지연 AudioBuffer + 법당 리버브 + 햅틱 진동 + 손맛 변주)
  const handle108MoktakTap = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(22)
    }
    playMoktakSound({ pitchJitter: 0.025, baseVolume: 0.90, reverbAmount: 0.16 })

    const next = moktak108Count + 1
    setMoktak108Count(next)

    // 애니메이션 바운스
    setIsMoktakAnimating(true)
    setTimeout(() => setIsMoktakAnimating(false), 120)

    // 파동 리플 생성 & 800ms 후 자동 소멸
    const rippleId = Date.now() + Math.random()
    setMoktakRipples((prev) => [...prev.slice(-1), { id: rippleId }])
    setTimeout(() => {
      setMoktakRipples((prev) => prev.filter((r) => r.id !== rippleId))
    }, 800)

    // 축원 단어 부유 텍스트 & 1.5초 후 자연스러운 소멸
    const benedictions = [
      '🙏 나무아미타불',
      '✨ 백팔번뇌 소멸',
      '🪷 마음 청정',
      '💛 청정 공덕 +1',
      '🕊️ 마음 평안',
      '🪔 소원 성취',
      '🌿 지혜 정진',
      '🌸 자비 광명',
      '🔔 대웅전 가피',
    ]
    const word = benedictions[next % benedictions.length]
    setMoktakFloatingTexts((prev) => [...prev.slice(-1), { id: rippleId, text: word }])
    setTimeout(() => {
      setMoktakFloatingTexts((prev) => prev.filter((f) => f.id !== rippleId))
    }, 1500)

    // 108번째 도달 시
    if (next === 108) {
      playSingingBowlSound()
      setIs108Completed(true)
      setIsAutoMoktakOn(false)
      addMoktakMerit()
    } else if (next % 9 === 0) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([25, 40, 25])
      }
    }
  }

  const handleReset108Moktak = () => {
    playSingingBowlSound()
    setMoktak108Count(0)
    setIs108Completed(false)
    setIsAutoMoktakOn(false)
    setMoktakRipples([])
    setMoktakFloatingTexts([])
    showToast('📿 목탁 카운트가 초기화되었습니다. 새로운 마음으로 정진하세요.')
  }

  const handleShare108Merit = () => {
    playSingingBowlSound()
    const code = currentUser?.code || referralCode || '33065540'
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const shareUrl = `${origin}/?ref=${code}&tab=home`
    const shareText = `[제주 소원사] 오늘 108 목탁 정진을 올리고 백팔번뇌를 맑게 비웠습니다. 부처님의 자비와 평안이 함께하시길 발원합니다.\n\n나도 마음 비우기: ${shareUrl}`

    if (navigator.share) {
      navigator.share({
        title: '제주 소원사 108 목탁 정진 회향',
        text: shareText,
        url: shareUrl,
      }).catch(() => {})
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`${shareText}`).then(() => {
        showToast('회향 축원문과 소원사 링크가 복사되었습니다. 카카오톡에 붙여넣어 보세요!')
      })
    }
  }

  // 총괄 관리자: 신규 회원/포교사 직접 등록
  const handleAdminAddMember = (e) => {
    e.preventDefault()
    const code8 = extractPhone8Code(adminNewPhone)
    if (!adminNewName.trim() || code8.length !== 8) {
      showToast('성함과 휴대폰 번호(뒤 8자리 포함)를 정확히 입력해 주세요.')
      return
    }
    if (members.some((m) => m.code === code8)) {
      showToast('이미 등록된 휴대폰 번호(고유코드)입니다.')
      return
    }
    const created = {
      temple_id: DEFAULT_TEMPLE_ID,
      code: code8,
      phone: formatPhone11(adminNewPhone),
      password_pin: '0000',
      name: adminNewName.trim(),
      dharma_name: adminNewDharma.trim(),
      birth_date: '',
      lunar_solar: '음력',
      address: '제주특별자치도',
      family_memo: '',
      role: adminNewRole,
      parent_code: adminNewParent || '55570267',
      bank_name: '',
      bank_account: '',
      account_holder: adminNewName.trim(),
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: {},
    }
    setMembers((prev) => [created, ...prev])
    if (supabase) {
      supabase.from('members').upsert([created], { onConflict: 'code' }).then()
    }
    setAdminNewName('')
    setAdminNewDharma('')
    setAdminNewPhone('')
    playSingingBowlSound()
    showToast(`✅ [${created.name}] 회원님이 등록되었습니다. (아이디/코드: ${created.code}, 초기비번: 0000)`)
  }

  // =========================================================================
  // 🏛️ [종무소 종합 전산 ERP]: 가족 사주 행 추가 / 삭제 / 수정 핸들러
  // =========================================================================
  const handleAddFamilyRow = () => {
    setRegFamilyList((prev) => [
      ...prev,
      {
        id: `fm-${Date.now()}`,
        relation: prev.length === 2 ? '장남' : prev.length === 3 ? '장녀' : '자녀',
        name: '',
        birth_year: '',
        birth_date: '',
        lunar_solar: '음력',
        dharma_name: '',
      },
    ])
  }

  const handleRemoveFamilyRow = (id) => {
    setRegFamilyList((prev) => prev.filter((item) => item.id !== id))
  }

  const handleUpdateFamilyRow = (id, field, value) => {
    setRegFamilyList((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value }
          if (field === 'birth_year' || field === 'birth_date') {
            const y = value.slice(0, 4)
            const { ganji, animal } = computeZodiacAndGanji(y)
            updated.ganji = ganji
            updated.animal = animal
          }
          return updated
        }
        return item
      })
    )
  }

  // ============================================================================
  // 신도 교적부 기반 [사찰 불사 & 위패 봉안 정식 접수] 모달 렌더러
  // ============================================================================
  // 동참 종목별 표준 권장 보시금 산정 헬퍼
  const getItemStandardPrice = (itemType) => {
    if (!itemType) return 100000
    if (itemType.includes('2기')) return 4000000
    if (itemType.includes('황금빛') || itemType.includes('흑색') || itemType.includes('생전예수재') || itemType.includes('영구위패')) return 2000000
    if (itemType.includes('단청') || itemType.includes('명패') || itemType.includes('기둥')) return 1000000
    if (itemType.includes('1년 인등') || itemType.includes('100일') || itemType.includes('기와')) return 100000
    if (itemType.includes('공양미')) return 50000
    return 100000
  }

  // 정산관제 원장에서 미입금 건 원터치 완납 처리
  // 정산 원장 착오 수정사항 저장
  const handleSaveEditedSettlement = (e) => {
    e?.preventDefault()
    if (!editingSettlement) return
    const s = editingSettlement
    const stdAmt = Number(s.standard_amount || s.total_amount || 0)
    const paidAmt = s.payment_status === 'refunded' || s.payment_status === 'pending' ? 0 : Number(s.paid_amount || 0)
    const unpaidAmt = Math.max(0, stdAmt - paidAmt)

    setSettlements((prev) =>
      prev.map((item) => (item.id === s.id ? { ...s, standard_amount: stdAmt, total_amount: stdAmt, paid_amount: paidAmt, unpaid_amount: unpaidAmt } : item))
    )

    // 신도 상태 동기화 (환불 시 위패/점등 원복)
    setMembers((prev) =>
      prev.map((m) => {
        if (m.code === s.member_code) {
          const isRefunded = s.payment_status === 'refunded'
          const isPending = s.payment_status === 'pending' || paidAmt === 0
          const isWipae = (s.item_name || '').includes('위패')
          const isIndeung = (s.item_name || '').includes('인등') || (s.item_name || '').includes('100일')

          return {
            ...m,
            wipae_count: isRefunded || isPending
              ? Math.max(0, (m.wipae_count || 0) - (isWipae ? ((s.item_name || '').includes('2기') ? 2 : 1) : 0))
              : m.wipae_count,
            extra_data: {
              ...(m.extra_data || {}),
              payment_amount: paidAmt,
              payment_status: isRefunded ? 'refunded' : isPending ? 'pending' : 'settled',
              ...(isIndeung && (isRefunded || isPending) ? { lantern_active: false, lantern_active_until: null } : {}),
            },
          }
        }
        return m
      })
    )

    setEditingSettlement(null)
    showToast('✓ 원장 수정사항이 정상 반영되었습니다.')
  }

  // 정산 원장 환불/접수취소 원터치 처리
  const handleRefundSettlement = (settlementId) => {
    const todayStr = new Date().toISOString().slice(0, 10)
    let targetMemberCode = null
    let targetItemName = ''

    setSettlements((prev) =>
      prev.map((s) => {
        if (s.id === settlementId) {
          targetMemberCode = s.member_code
          targetItemName = s.item_name || ''
          return {
            ...s,
            payment_status: 'refunded',
            paid_amount: 0,
            unpaid_amount: 0,
            paid_date: todayStr,
            memo: (s.memo ? s.memo + ' ' : '') + `[${todayStr} 환불완료/수당회수]`,
          }
        }
        return s
      })
    )

    if (targetMemberCode) {
      const isWipae = targetItemName.includes('위패')
      const isIndeung = targetItemName.includes('인등') || targetItemName.includes('100일')
      setMembers((prev) =>
        prev.map((m) => {
          if (m.code === targetMemberCode) {
            return {
              ...m,
              wipae_count: isWipae ? Math.max(0, (m.wipae_count || 0) - (targetItemName.includes('2기') ? 2 : 1)) : m.wipae_count,
              extra_data: {
                ...(m.extra_data || {}),
                payment_amount: 0,
                payment_status: 'refunded',
                ...(isIndeung ? { lantern_active: false, lantern_active_until: null } : {}),
              },
            }
          }
          return m
        })
      )
    }

    setEditingSettlement(null)
    showToast('💸 환불 및 접수 취소 처리가 완료되었습니다. (추천인 수당 전액 회수)')
  }

  // 착오 입력 원장 기록 완전 삭제
  const handleDeleteSettlement = (settlementId) => {
    setSettlements((prev) => prev.filter((s) => s.id !== settlementId))
    setEditingSettlement(null)
    showToast('🗑️ 착오 입력 장부 기록이 완전히 삭제되었습니다.')
  }

  const handleConfirmSettlementPayment = (settlementId) => {
    const todayStr = new Date().toISOString().slice(0, 10)
    const target = settlements.find((s) => s.id === settlementId)
    if (target) {
      const stdAmt = Number(target.standard_amount || target.total_amount || 0)
      const believerName = target.believer_name || '신도'
      const itemName = target.item_name || '불사 종목'
      if (!window.confirm(`[${believerName}] 신도님의 [${itemName}]\n약정 잔액(${stdAmt.toLocaleString()}원) 완납 입금을 확인하고 실시간 정산을 집행하시겠습니까?`)) {
        return
      }
    }
    setSettlements((prev) =>
      prev.map((s) => {
        if (s.id === settlementId) {
          const stdAmt = Number(s.standard_amount || s.total_amount || 0)
          return {
            ...s,
            payment_status: 'confirmed',
            paid_amount: stdAmt,
            unpaid_amount: 0,
            paid_date: todayStr,
          }
        }
        return s
      })
    )
    showToast('✓ 입금 완납 확인 및 소원사 조직표 정산 집행이 완료되었습니다!')
  }

  // 1. 접수 등록 버튼 클릭 시 중앙 확인 모달 팝업 오픈
  const handleRegisterSettlementForMember = (e) => {
    e?.preventDefault()
    if (!settlementTargetMember) {
      showToast('접수할 신도 정보가 없습니다.')
      return
    }

    const m = settlementTargetMember
    const agent1Code = m.parent_code || '33065540'
    const agent1 = members.find((a) => a.code === agent1Code) || members.find((a) => a.code === '33065540')
    const isKimCheolSoo = agent1?.code === '33065540' || agent1?.code === '55400267'
    const isYangYoungMoon = agent1?.code === '55570267'
    const agent2 = (!isKimCheolSoo && !isYangYoungMoon)
      ? (members.find((a) => a.code === (agent1?.parent_code || '33065540')) || members.find((a) => a.code === '33065540'))
      : null
    const agent3 = null

    const todayStr = new Date().toISOString().slice(0, 10)
    const stdAmount = Number(settlementStandardAmount) || 0
    const actualPaidAmount = settlementPaymentStatus === 'pending' ? 0 : Number(settlementPaidAmount) || 0
    const unpaidAmt = Math.max(0, stdAmount - actualPaidAmount)

    // 브라우저 최상단 window.confirm 대신 화면 정중앙 전용 모달 팝업 오픈!
    setPendingSettlementConfirm({
      m,
      agent1,
      agent2,
      agent3,
      stdAmount,
      actualPaidAmount,
      unpaidAmt,
      todayStr,
      settlementItemType,
      settlementPaymentStatus,
    })
  }

  // 2. 중앙 확인 모달에서 [최종 등록 확인] 클릭 시 실제 회계 및 불사 집행
  const executeFinalSettlementRegistration = (data) => {
    const { m, agent1, agent2, agent3, stdAmount, actualPaidAmount, unpaidAmt, todayStr } = data

    const newRecord = {
      id: 's-' + Date.now(),
      temple_id: DEFAULT_TEMPLE_ID,
      member_code: m.code,
      believer_name: `${m.name}${m.dharma_name ? ` (${m.dharma_name})` : ''}`,
      believer_phone: m.phone || '',
      item_name: settlementItemType,
      standard_amount: stdAmount,
      total_amount: stdAmount, // 표준 약정금액
      paid_amount: actualPaidAmount, // 실제 입금금액
      unpaid_amount: unpaidAmt, // 미납 잔액
      applied_date: settlementAppliedDate || todayStr, // 신청/접수일자
      paid_date: settlementPaymentStatus !== 'pending' ? (settlementPaidDate || todayStr) : null, // 실제 입금일자
      payment_method: settlementPaymentMethod,
      payment_status: settlementPaymentStatus, // confirmed, partial, pending
      agent_1st_code: agent1 ? agent1.code : null,
      agent_1st_name: agent1
        ? `${agent1.name}${agent1.dharma_name ? `(${agent1.dharma_name})` : ''} (${agent1.role === 'temple_admin' ? '신도회장' : agent1.role === 'master' ? '총괄위원장' : '포교위원장'})`
        : '-',
      agent_2nd_code: agent2 ? agent2.code : null,
      agent_2nd_name: agent2
        ? `${agent2.name}${agent2.dharma_name ? `(${agent2.dharma_name})` : ''} (${agent2.role === 'temple_admin' ? '신도회장' : '총괄위원장'})`
        : '-',
      agent_3rd_code: agent3 ? agent3.code : null,
      agent_3rd_name: agent3
        ? `${agent3.name}${agent3.dharma_name ? `(${agent3.dharma_name})` : ''} (신도회장)`
        : '-',
      memo: settlementMemo,
      created_at: settlementAppliedDate || todayStr,
    }

    const isIndeung = settlementItemType.includes('인등')
    const is100d = settlementItemType.includes('100일')
    const lanternId = isIndeung ? 'indeung_1yr' : is100d ? 'prayer_100d' : null
    const durDays = isIndeung ? 365 : is100d ? 100 : 7
    const untilIso = new Date(Date.now() + durDays * 86400000).toISOString()
    const isPaymentActive = settlementPaymentStatus !== 'pending' && actualPaidAmount > 0

    // 인등 및 100일 기도: 완납 또는 일부 납부(분납) 시 즉시 대웅전 점등 및 사시예불 축원 명부에 자동 편성!
    if ((isIndeung || is100d) && isPaymentActive) {
      const newPrayer = {
        id: 'p-' + Date.now(),
        temple_id: DEFAULT_TEMPLE_ID,
        member_code: m.code,
        believer_name: `${m.name}${m.dharma_name ? ` (${m.dharma_name})` : ''}`,
        believer_phone: m.phone || '',
        agent_code: m.parent_code || '33065540',
        wish_category: isIndeung ? '대웅전 1년 인등(가족등)' : '100일 소원성취 특별기도',
        prayer_type: lanternId,
        duration_days: durDays,
        family_members_count: m.family_members?.length || 1,
        wish_text: settlementMemo || '지극정성으로 가내 평안과 소원성취를 발원합니다.',
        status: 'prayed',
        prayed_at: '종무소 정식 접수 (사시예불 축원 연동)',
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 16),
      }
      setPrayers((prev) => [newPrayer, ...prev])
    setLatestSubmittedPrayerId(newPrayer.id)
    }

    setSettlements((prev) => [newRecord, ...prev])
    setMembers((prev) =>
      prev.map((item) =>
        item.code === m.code
          ? {
              ...item,
              merit_count: (item.merit_count || 0) + 1,
              // 위패 봉안 수량: 완납 또는 일부 납부(분납) 시 향후 완납을 전제로 불사·위패 공식 집행 및 카운트 반영!
              wipae_count: (item.wipae_count || 0) + (
                isPaymentActive && settlementItemType.includes('위패')
                  ? (settlementItemType.includes('2기') ? 2 : 1)
                  : 0
              ),
              extra_data: {
                ...(item.extra_data || {}),
                prayer_title: settlementItemType,
                payment_amount: actualPaidAmount,
                standard_amount: stdAmount,
                unpaid_amount: unpaidAmt,
                applied_date: settlementAppliedDate || todayStr,
                paid_date: isPaymentActive ? (settlementPaidDate || todayStr) : null,
                payment_status: settlementPaymentStatus === 'confirmed' ? 'settled' : settlementPaymentStatus === 'partial' ? 'partial' : 'pending',
                ...(lanternId ? {
                  lantern_type: lanternId,
                  lantern_active: isPaymentActive,
                  lantern_active_until: isPaymentActive ? untilIso : null,
                  lantern_started_at: todayStr,
                } : {})
              }
            }
          : item
      )
    )

    playSingingBowlSound()
    setPendingSettlementConfirm(null)
    setShowSettlementModal(false)
    setSettlementTargetMember(null)
    setSettlementMemo('')
    showToast(`🪷 [${m.name}] 신도님의 [${settlementItemType}] 접수 및 회계 처리가 완결되었습니다!`)
  }


  // 🏛️ 종무소 신도 & 가족 사주 통합 신적부 등록 핸들러 (현장/전화 접수용)
  const handleRegisterFamilyMember = (e) => {
    e.preventDefault()
    const code8 = extractPhone8Code(regBelieverPhone)
    if (!regBelieverName.trim() || code8.length !== 8) {
      showToast('대표 신도 성함과 휴대폰 번호(뒤 8자리 포함)를 정확히 입력해 주세요.')
      return
    }
    if (members.some((m) => m.code === code8)) {
      showToast('이미 등록된 휴대폰 번호(고유코드)입니다.')
      return
    }

    // 가족 목록 정제 및 간지/띠/나이 정밀 계산
    const cleanedFamily = regFamilyList
      .filter((f) => f.name && f.name.trim())
      .map((f, idx) => {
        const year = f.birth_year || (f.birth_date ? f.birth_date.slice(0, 4) : '')
        const { ganji, animal } = computeZodiacAndGanji(year)
        return {
          id: f.id || `fm-${Date.now()}-${idx}`,
          relation: f.relation || '가족',
          name: f.name.trim(),
          dharma_name: (f.dharma_name || '').trim(),
          birth_year: year,
          birth_date: f.birth_date || (year ? `${year}-01-01` : ''),
          lunar_solar: f.lunar_solar || '음력',
          ganji,
          animal,
        }
      })

    const sejuMember = cleanedFamily.find((f) => f.relation.includes('세주') || f.relation.includes('가장'))
    const mainBirthYear = sejuMember?.birth_year || cleanedFamily[0]?.birth_year || ''

    const newMember = {
      temple_id: DEFAULT_TEMPLE_ID,
      code: code8,
      phone: formatPhone11(regBelieverPhone),
      password_pin: '0000',
      name: regBelieverName.trim(),
      dharma_name: regBelieverDharma.trim(),
      birth_date: mainBirthYear ? `${mainBirthYear}-01-01` : '',
      lunar_solar: '음력',
      address: regBelieverAddress.trim() || '제주특별자치도 제주시',
      family_memo: sejuMember
        ? `세주: ${sejuMember.name} (${sejuMember.ganji || ''} ${sejuMember.animal || ''})`
        : `가족 ${cleanedFamily.length}인 등록됨`,
      family_members: cleanedFamily,
      role: 'believer',
      parent_code: regBelieverParent || '55570267', // 1번 본사(양영문 창건주 회장) 또는 선택 귀속처
      bank_name: '',
      bank_account: '',
      account_holder: regBelieverName.trim(),
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: {
        registered_by: 'jongmuso_pc',
        registered_at: new Date().toISOString(),
      },
    }

    setMembers((prev) => [newMember, ...prev])
    if (supabase) {
      supabase.from('members').upsert([newMember], { onConflict: 'code' }).then()
    }

    // 동시 기도 접수 처리 (1일등, 100일기도, 1년인등 등)
    if (regPrayerType !== 'none') {
      const prayerConfig = {
        lantern_1d: { category: '1일 소원등', duration: 1, status: 'prayed' },
        prayer_100d: { category: '100일 특별기도', duration: 100, status: 'prayed' },
        indeung_1yr: { category: '대웅전 1년 인등(가족등)', duration: 365, status: 'prayed' },
        jesujae: { category: '생전예수재 황금위패', duration: null, status: 'completed' },
      }[regPrayerType] || { category: '소원기도', duration: 7, status: 'prayed' }

      const newPrayer = {
        id: 'p-' + Date.now(),
        temple_id: DEFAULT_TEMPLE_ID,
        member_code: code8,
        believer_name: `${newMember.name}${newMember.dharma_name ? ` (${newMember.dharma_name})` : ''}`,
        believer_phone: newMember.phone,
        agent_code: newMember.parent_code,
        wish_category: prayerConfig.category,
        prayer_type: regPrayerType,
        duration_days: prayerConfig.duration,
        family_members_count: cleanedFamily.length || 1,
        wish_text:
          regWishText.trim() ||
          (prayerConfig.category === '대웅전 1년 인등(가족등)'
            ? '대웅전 부처님 전에 1년 인등을 정성껏 밝히오니 온 가족 무병장수하고 사업번창을 발원합니다.'
            : '지극정성으로 가내 평안과 소원성취를 발원하옵니다.'),
        status: prayerConfig.status,
        prayed_at: '종무소 현장 접수 (사시예불 축원 연동)',
        created_at: new Date().toISOString().replace('T', ' ').slice(0, 16),
      }

      setPrayers((prev) => [newPrayer, ...prev])
      if (supabase) {
        supabase.from('prayers').insert([newPrayer]).then()
      }
    }

    // 폼 초기화
    setRegBelieverName('')
    setRegBelieverDharma('')
    setRegBelieverPhone('')
    setRegWishText('')
    setRegPrayerType('none')
    setRegFamilyList([
      { id: `fm-${Date.now()}-1`, relation: '세주(가장)', name: '', birth_year: '', birth_date: '', lunar_solar: '음력', dharma_name: '' },
      { id: `fm-${Date.now()}-2`, relation: '배우자', name: '', birth_year: '', birth_date: '', lunar_solar: '음력', dharma_name: '' },
    ])

    playSingingBowlSound()
    showToast(`✅ [${newMember.name}] 불자님 및 가족 ${cleanedFamily.length}인 신적부 등록 완료! (코드: #${newMember.code})`)
  }

  // 📂 기존 전산 엑셀/CSV 데이터 분석(파싱) 핸들러
  const handleParseExcel = () => {
    if (!excelPasteText.trim()) {
      showToast('엑셀에서 복사한 내용을 텍스트창에 붙여넣어 주세요.')
      return
    }
    const lines = excelPasteText.trim().split('\n')
    const rows = []
    lines.forEach((line) => {
      if (!line.trim()) return
      const parts = line.includes('\t') ? line.split('\t') : line.split(',')
      if (parts.length >= 2) {
        const name = parts[0]?.trim()
        const phone = parts[1]?.trim()
        const dharma = parts[2]?.trim() || ''
        const address = parts[3]?.trim() || '제주특별자치도'
        const familyMemo = parts[4]?.trim() || ''
        const code8 = extractPhone8Code(phone)
        if (name && code8 && code8.length === 8) {
          rows.push({
            name,
            phone: formatPhone11(phone),
            code: code8,
            dharma_name: dharma,
            address,
            family_memo: familyMemo,
          })
        }
      }
    })
    if (rows.length === 0) {
      showToast('유효한 신도 데이터(이름, 전화번호 8자리 이상)를 찾지 못했습니다.')
      return
    }
    setExcelParsedRows(rows)
    showToast(`총 ${rows.length}명의 기존 신도 데이터가 분석되었습니다. 아래 [일괄 등록]을 누르세요.`)
  }

  // 📂 분석된 엑셀 신도 데이터 Supabase DB로 일괄 저장
  const handleBatchImportExcel = async () => {
    if (excelParsedRows.length === 0) return
    setIsExcelUploading(true)
    const newMembers = excelParsedRows.map((r) => ({
      temple_id: DEFAULT_TEMPLE_ID,
      code: r.code,
      phone: r.phone,
      password_pin: '0000',
      name: r.name,
      dharma_name: r.dharma_name,
      birth_date: '',
      lunar_solar: '음력',
      address: r.address,
      family_memo: r.family_memo,
      role: 'believer',
      parent_code: r.parent_code || '55570267', // 구전산 이관 신도는 양영문 창건주 회장(사찰본부) 직속 산하로 100% 귀속
      bank_name: '',
      bank_account: '',
      account_holder: r.name,
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: { imported_from_excel: true, imported_at: new Date().toISOString() },
    }))

    setMembers((prev) => {
      const existingCodes = new Set(prev.map((m) => m.code))
      const toAdd = newMembers.filter((m) => !existingCodes.has(m.code))
      return [...toAdd, ...prev]
    })

    if (supabase) {
      try {
        await supabase.from('members').upsert(newMembers, { onConflict: 'code' })
      } catch (err) {
        console.error('Excel batch import error:', err)
      }
    }

    setIsExcelUploading(false)
    setExcelParsedRows([])
    setExcelPasteText('')
    playSingingBowlSound()
    showToast(`🎉 기존 전산 신도 ${newMembers.length}명이 소원사 DB로 완벽히 일괄 이관되었습니다!`)
  }

  // ✏️ 신도 상세 카드에서 정보 수정 저장 핸들러
  const handleSaveMemberEdit = async () => {
    if (!memberEditForm) return
    const compBirth = computeZodiacAndGanji(memberEditForm.birth_year || memberEditForm.birth_date)
    const updatedMember = {
      ...selectedMemberDetail,
      name: memberEditForm.name.trim(),
      dharma_name: (memberEditForm.dharma_name || '').trim(),
      gender: memberEditForm.gender || '여',
      phone: formatPhone11(memberEditForm.phone),
      tel: (memberEditForm.tel || '').trim(),
      birth_year: (memberEditForm.birth_year || '').trim(),
      birth_date: memberEditForm.birth_year ? `${memberEditForm.birth_year.trim()}-01-01` : (memberEditForm.birth_date || ''),
      lunar_solar: memberEditForm.lunar_solar || '음력',
      ganji: compBirth.ganji || selectedMemberDetail.ganji || '',
      animal: compBirth.animal || selectedMemberDetail.animal || '',
      address: (memberEditForm.address || '').trim(),
      role: memberEditForm.role || selectedMemberDetail.role || 'believer',
      parent_code: memberEditForm.parent_code || selectedMemberDetail.parent_code || '55570267',
      password_pin: (memberEditForm.password_pin || selectedMemberDetail.password_pin || '0000').slice(0, 4),
      family_memo: (memberEditForm.family_memo || '').trim(),
      admin_notes: (memberEditForm.admin_notes || '').trim(),
      family_members: memberEditForm.family_members || [],
      extra_data: {
        ...(selectedMemberDetail.extra_data || {}),
        family_members: memberEditForm.family_members || [],
        gender: memberEditForm.gender || '여',
        tel: (memberEditForm.tel || '').trim(),
        birth_year: (memberEditForm.birth_year || '').trim(),
        admin_notes: (memberEditForm.admin_notes || '').trim(),
        last_edited_at: new Date().toISOString(),
      },
    }

    setMembers((prev) =>
      prev.map((m) => (m.code === updatedMember.code ? updatedMember : m))
    )
    setSelectedMemberDetail(updatedMember)
    setIsEditingMember(false)

    if (supabase) {
      try {
        await supabase
          .from('members')
          .update({
            name: updatedMember.name,
            dharma_name: updatedMember.dharma_name,
            phone: updatedMember.phone,
            birth_date: updatedMember.birth_date,
            lunar_solar: updatedMember.lunar_solar,
            address: updatedMember.address,
            role: updatedMember.role,
            parent_code: updatedMember.parent_code,
            password_pin: updatedMember.password_pin,
            family_memo: updatedMember.family_memo,
            extra_data: updatedMember.extra_data,
          })
          .eq('code', updatedMember.code)
      } catch (err) {
        console.error('Member edit update error:', err)
      }
    }

    playSingingBowlSound()
    showToast(`✅ [${updatedMember.name}] 신도님의 교적부 상세 정보가 성공적으로 저장되었습니다.`)
  }

  // 총괄 관리자: 신규 불사 접수 & 실시간 계보 정산 실행
  const handleAddSettlement = (e) => {
    e.preventDefault()
    if (!simBelieverName.trim()) {
      showToast('동참 신도님 성함을 입력해 주세요.')
      return
    }
    const agent1 = members.find((a) => a.code === simAgentCode)
    const agent2 = agent1?.parent_code
      ? members.find((a) => a.code === agent1.parent_code)
      : null
    const agent3 = agent2?.parent_code
      ? members.find((a) => a.code === agent2.parent_code)
      : null

    const targetMember = matchedBelieverForSettlement
    const todayStr = new Date().toISOString().slice(0, 10)

    const newRecord = {
      id: 's-' + Date.now(),
      temple_id: DEFAULT_TEMPLE_ID,
      member_code: targetMember ? targetMember.code : null,
      believer_name: simBelieverName.trim(),
      believer_phone: targetMember ? targetMember.phone : '',
      item_name: simItemType,
      total_amount: Number(simAmount),
      agent_1st_code: agent1 ? agent1.code : null,
      agent_1st_name: agent1
        ? `${agent1.name}${agent1.dharma_name ? `(${agent1.dharma_name})` : ''} (${agent1.role === 'temple_admin' ? '신도회장' : agent1.role === 'master' ? '총괄위원장' : '포교위원장'})`
        : '-',
      agent_2nd_code: agent2 ? agent2.code : null,
      agent_2nd_name: agent2
        ? `${agent2.name}${agent2.dharma_name ? `(${agent2.dharma_name})` : ''} (${agent2.role === 'temple_admin' ? '신도회장' : '총괄위원장'})`
        : '-',
      agent_3rd_code: agent3 ? agent3.code : null,
      agent_3rd_name: agent3
        ? `${agent3.name}${agent3.dharma_name ? `(${agent3.dharma_name})` : ''} (신도회장)`
        : '-',
      payment_status: 'confirmed',
      created_at: todayStr,
    }

    setSettlements((prev) => [newRecord, ...prev])
    if (targetMember) {
      setMembers((prev) =>
        prev.map((m) =>
          m.code === targetMember.code
            ? { ...m, merit_count: (m.merit_count || 0) + 1, wipae_count: (m.wipae_count || 0) + 1 }
            : m
        )
      )
    }
    setSimBelieverName('')
    playSingingBowlSound()
    showToast(`💰 [${newRecord.believer_name}] 신도님의 불사 접수 및 1·2·3차 실시간 정산이 완료되었습니다.`)
  }

  // 요율 조정 핸들러
  const updateRule = (key, val) => {
    const num = Math.max(0, Math.min(60, Number(val)))
    const next = { ...commissionRules, [key]: num }
    const sumOthers = next.rate1st + next.rate2nd + next.rate3rd + next.ratePlatform
    next.rateTemple = Math.max(0, 100 - sumOthers)
    setCommissionRules(next)
  }

  // 포교위원 추천 링크 복사
  const handleCopyRefLink = (code) => {
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const url = `${origin}/?ref=${code}`
    navigator.clipboard?.writeText(url)
    showToast(`📋 도반 연결 링크가 복사되었습니다: ${url}`)
  }

  // 도반에게 카카오톡 소원등 복(福) 선물하기 (대웅전 삼존불 피드 카드 또는 모바일 공유 fallback)
  const handleShareKakao = (code, userName) => {
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const shareUrl = `${origin}/?ref=${code}&tab=lantern`
    const senderName = userName ? `${userName} 불자님` : '소원사 도반님'
    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922'
    const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_altar_card.jpg?v=3'

    // 1) Kakao JavaScript SDK 공식 피드 카드 (정갈한 itemContent 테이블 포함)
    if (typeof window !== 'undefined' && window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(kakaoKey)
        }
        if (window.Kakao.isInitialized() && window.Kakao.Share) {
          window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: '🪷 제주 소원사 1일 무료 소원등 복(福) 선물',
              description: `${senderName}께서 보내신 무료 소원등 선물입니다.\n부처님 전에 마음속 간절한 소원을 밝혀보세요.`,
              imageUrl: altarImageUrl,
              imageWidth: 1024,
              imageHeight: 693,
              link: {
                mobileWebUrl: shareUrl,
                webUrl: shareUrl,
              },
            },
            itemContent: {
              profileText: '제주 소원사 모바일 법당 · 도반 축원 선물',
              titleImageText: '무료 소원등 점등권',
              titleImageCategory: '대웅전 삼존불 점등',
              items: [
                { item: '보낸도반', itemOp: senderName },
                { item: '선물내역', itemOp: '1일 무료 소원등 점등권' },
                { item: '정진도량', itemOp: '제주 소원사 대웅전' },
              ],
            },
            buttons: [
              {
                title: '🪔 무료 소원등 켜고 축원받기',
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl,
                },
              },
            ],
          })
          return
        }
      } catch (err) {
        console.warn('Kakao SDK share fallback:', err)
      }
    }

    // 2) 브라우저 네이티브 공유 / 복사 fallback
    const shareTitle = '🪷 제주 소원사 소원등 복(福) 선물'
    const shareText = `[제주 소원사 모바일 법당]\n${senderName}께서 보낸 소원등 선물\n부처님 전에 소원을 밝혀보세요.\n아래 링크를 터치하여 대웅전에 소원등을 밝혀보세요.`

    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      }).catch((err) => {
        if (err?.name !== 'AbortError') {
          navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
          showToast('🙏 소원등 인연 링크가 복사되었습니다. 카카오톡 대화방에 붙여넣어 전해보세요!')
        }
      })
    } else {
      navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
      showToast('🙏 소원등 인연 링크가 복사되었습니다. 카카오톡 대화방에 붙여넣어 전해보세요!')
    }
  }

  // 가족·지인에게 내 소원등 또는 사경 회향 알리기 (대웅전 삼존불 공식 카카오 피드 카드 - 맞춤형 발원문 & 연등 정보)
  const handleShareMyLantern = (believerName, customOptions = {}) => {
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const code = currentUser?.code || referralCode || '33065540'
    const name = believerName ? `${believerName} 불자님` : (currentUser?.name ? `${currentUser.name} 불자님` : '도반님')
    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922'
    const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_altar_card.jpg?v=3'

    const isSutra = customOptions?.type === 'sutra'
    const shareUrl = `${origin}/?ref=${code}&tab=${isSutra ? 'sutra' : 'lantern'}`

    const category = customOptions?.category || lanternData?.wish_category || '가족건강'
    const wishText = customOptions?.wishText || lanternData?.wish_text || '온 가족의 무병장수와 만복·소원성취를 발원합니다.'
    const streak = customOptions?.streak || userLanternStats?.streak || 1
    const totalCount = customOptions?.totalCount || userLanternStats?.totalCount || 1

    const sutraTitle = customOptions?.sutraTitle || currentSutra?.title || '반야심경'
    const sutraText = customOptions?.sutraText || currentSutra?.text || '색즉시공 공즉시색 수상행식 역부여시'

    let cardTitle = ''
    let cardDesc = ''
    let itemContent = null
    let btnTitle = '🪔 1일 무료 소원등 함께 밝히기'

    if (isSutra) {
      cardTitle = `🪷 제주 소원사 [${sutraTitle} 사경] 지혜 복(福) 나눔`
      const cleanSutra = sutraText.length > 50 ? `${sutraText.slice(0, 50)}…` : sutraText
      cardDesc = `“${cleanSutra}”\n${name}께서 사경 정진을 마치고 지혜와 복덕을 전합니다.`
      btnTitle = '✍️ 한줄 사경 함께하기'
      itemContent = {
        profileText: '제주 소원사 모바일 법당 · 사경 회향 공덕',
        titleImageText: sutraTitle,
        titleImageCategory: '부처님 말씀 일일 사경',
        items: [
          { item: '정진불자', itemOp: name },
          { item: '회향경전', itemOp: sutraTitle },
          { item: '봉안사찰', itemOp: '제주 소원사 대웅전' },
        ],
      }
    } else {
      cardTitle = `🪷 제주 소원사 [${category}] 소원등 복(福) 나눔`
      const cleanWish = wishText.length > 50 ? `${wishText.slice(0, 50)}…` : wishText
      cardDesc = `“${cleanWish}”\n${name}의 정성스런 등불이 부처님 전에 밝혀졌습니다.`
      btnTitle = '🪔 1일 무료 소원등 함께 밝히기'
      itemContent = {
        profileText: '제주 소원사 모바일 법당 · 대웅전 소원등',
        titleImageText: `[${category}] 발원등`,
        titleImageCategory: `🔥 ${streak}일 연속 정진`,
        items: [
          { item: '발원불자', itemOp: name },
          { item: '발원분야', itemOp: category },
          { item: '정진현황', itemOp: `🔥 ${streak}일 연속 (총 ${totalCount}회 점등)` },
          { item: '봉안사찰', itemOp: '제주 소원사 대웅전' },
        ],
      }
    }

    // 1) Kakao JavaScript SDK 공식 피드 카드 (동일한 1024x693 규격 삼존불 배너 + 상세 테이블)
    if (typeof window !== 'undefined' && window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(kakaoKey)
        }
        if (window.Kakao.isInitialized() && window.Kakao.Share) {
          window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: cardTitle,
              description: cardDesc,
              imageUrl: altarImageUrl,
              imageWidth: 1024,
              imageHeight: 693,
              link: {
                mobileWebUrl: shareUrl,
                webUrl: shareUrl,
              },
            },
            itemContent: itemContent,
            buttons: [
              {
                title: btnTitle,
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl,
                },
              },
            ],
          })
          return
        }
      } catch (err) {
        console.warn('Kakao share fallback:', err)
      }
    }

    // 2) 브라우저 네이티브 공유 / 복사 fallback
    const shareTitle = cardTitle
    const shareText = `[제주 소원사 대웅전]\n${cardDesc}\n아래 카드를 터치하여 함께 정진에 동참해보세요.`

    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      }).catch((err) => {
        if (err?.name !== 'AbortError') {
          navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
          showToast('📋 축원 링크가 복사되었습니다! 카카오톡에 전해보세요.')
        }
      })
    } else {
      navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
      showToast('📋 축원 링크가 복사되었습니다! 카카오톡에 전해보세요.')
    }
  }

  // 대웅전 참배 회향 카카오톡 공유 (클릭 시 ?sanctuary=true 로 대웅전 직통 연결)
  const handleShareSanctuary = ({ believerName, bowCount = 0, moktakCount = 0, yeomjuCount = 0 } = {}) => {
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const code = currentUser?.code || referralCode || '33065540'
    const shareUrl = `${origin}/?ref=${code}&sanctuary=true`
    const name = believerName ? `${believerName} 불자님` : (currentUser?.name ? `${currentUser.name} 불자님` : '소원사 도반님')
    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922'
    const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_altar_card.jpg?v=3'

    const acts = []
    if (bowCount > 0) acts.push(`절 ${bowCount}배`)
    if (moktakCount > 0) acts.push(`목탁 ${moktakCount}타`)
    if (yeomjuCount > 0) acts.push(`염주 ${yeomjuCount}알`)
    const hasActs = acts.length > 0
    const actSummary = hasActs ? acts.join(' · ') : '대웅전 삼존불 참배'

    const itemsList = [
      { item: '정진불자', itemOp: name },
      { item: '참배정진', itemOp: actSummary },
      { item: '회향축원', itemOp: '가족·도반에게 부처님 가피 충만' },
      { item: '소원발원', itemOp: '모든 소원 원만성취 및 평안' },
    ]

    if (typeof window !== 'undefined' && window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(kakaoKey)
        }
        if (window.Kakao.isInitialized() && window.Kakao.Share) {
          window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: '🪷 복(福) 나눔',
              description: '삼보에 올린 참배 공덕을 함께 나눕니다.',
              imageUrl: altarImageUrl,
              imageWidth: 1024,
              imageHeight: 693,
              link: {
                mobileWebUrl: shareUrl,
                webUrl: shareUrl,
              },
            },
            itemContent: {
              profileText: '제주 소원사 모바일 법당',
              titleImageText: '대웅전 삼존불 참배',
              titleImageCategory: '소원성취 기도도량',
              items: itemsList,
            },
            buttons: [
              {
                title: '🙇 대웅전 참배 바로가기',
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl,
                },
              },
            ],
          })
          return
        }
      } catch (err) {
        console.warn('Kakao share sanctuary fallback:', err)
      }
    }

    // fallback
    const shareText = `[제주 소원사 대웅전 참배 회향]\n${cardDesc}\n아래 링크를 터치하여 대웅전에 부처님을 마주해보세요.`
    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      }).catch((err) => {
        if (err?.name !== 'AbortError') {
          navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
          showToast('📋 대웅전 참배 링크가 복사되었습니다! 카카오톡에 전해보세요.')
        }
      })
    } else {
      navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
      showToast('📋 대웅전 참배 링크가 복사되었습니다! 카카오톡에 전해보세요.')
    }
  }

  // 오늘의 부처님 말씀 카카오톡 피드 카드 공유 (법공양 및 추천인 결속)
  const handleShareDailyQuote = (quote) => {
    playMoktakSound()
    const code = currentUser?.code || referralCode || '33065540'
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const quoteIndex = DAILY_QUOTES.findIndex((q) => q.verse === quote.verse)
    const qParam = quoteIndex !== -1 ? `&q=${quoteIndex}` : ''
    const shareUrl = `${origin}/?ref=${code}&tab=home&section=quote${qParam}#daily-quote-section`
    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY || '6e9a618a3862f884e3eece4bb6550922'
    const altarImageUrl = 'https://sowonpray.vercel.app/images/sowonsa_altar_card.jpg?v=3'

    // 1) Kakao JavaScript SDK 정식 피드 카드 전송 (1번 접수증처럼 itemContent 지혜법문표 탑재!)
    if (typeof window !== 'undefined' && window.Kakao) {
      try {
        if (!window.Kakao.isInitialized()) {
          window.Kakao.init(kakaoKey)
        }
        if (window.Kakao.isInitialized() && window.Kakao.Share) {
          const { lunarText, jaeilBadge } = getTodayLunarAndJaeil()
          const senderLabel = currentUser?.name
            ? `${currentUser.name}${currentUser.dharma_name ? ` (${currentUser.dharma_name})` : ''}`
            : '소원사 도반'

          // 카카오톡 피드 카드의 본문(description)은 2줄 제한(-webkit-line-clamp: 2)이 있어 긴 말씀이 잘립니다.
          // 따라서 부처님 말씀의 앞 구절을 제목(title: 굵은 글씨)에, 뒷 구절과 출처를 본문(description)에 배치하여
          // 2개 영역이 하나로 자연스럽게 이어지며 단 1글자도 잘림 없이 전체 말씀이 100% 온전하게 노출되도록 구현합니다.
          let cardTitle = '🪷 오늘의 부처님 말씀'
          let cardDesc = `“${quote.verse}”\n— ${quote.source}`

          if (quote.verse.length > 28) {
            const commaIdx = quote.verse.indexOf(',')
            if (commaIdx !== -1 && commaIdx >= 12 && commaIdx <= 35) {
              cardTitle = '“' + quote.verse.slice(0, commaIdx + 1).trim()
              cardDesc = quote.verse.slice(commaIdx + 1).trim() + '”\n— ' + quote.source
            } else {
              const half = Math.floor(quote.verse.length / 2)
              let splitIdx = quote.verse.lastIndexOf(' ', half + 8)
              if (splitIdx === -1 || splitIdx < 12) splitIdx = half
              cardTitle = '“' + quote.verse.slice(0, splitIdx).trim()
              cardDesc = quote.verse.slice(splitIdx).trim() + '”\n— ' + quote.source
            }
          }

          window.Kakao.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: cardTitle,
              description: cardDesc,
              imageUrl: altarImageUrl,
              imageWidth: 1024,
              imageHeight: 500,
              link: {
                mobileWebUrl: shareUrl,
                webUrl: shareUrl,
              },
            },
            buttons: [
              {
                title: '📖 오늘의 법문 마주하기',
                link: {
                  mobileWebUrl: shareUrl,
                  webUrl: shareUrl,
                },
              },
            ],
          })
          return
        }
      } catch (err) {
        console.warn('Kakao daily quote share fallback:', err)
      }
    }

    // 2) 브라우저 네이티브 공유 / 복사 fallback
    const shareText = `📿 [제주 소원사 오늘의 부처님 말씀]\n\n"${quote.verse}"\n— ${quote.source}\n\n💡 뜻풀이: ${quote.commentary}\n\n🙏 매일 아침 함께하는 모바일 법당:\n${shareUrl}`
    if (navigator.share) {
      navigator.share({
        title: '제주 소원사 오늘의 부처님 말씀',
        text: shareText,
        url: shareUrl,
      }).catch((err) => {
        if (err?.name !== 'AbortError') {
          navigator.clipboard?.writeText(shareText)
          showToast('📋 부처님 말씀이 복사되었습니다. 카카오톡으로 전해보세요!')
        }
      })
    } else {
      navigator.clipboard?.writeText(shareText)
      showToast('📋 부처님 말씀이 복사되었습니다. 카카오톡으로 전해보세요!')
    }
  }

  // QR코드 모달/펼침 상태
  const [showQrCode, setShowQrCode] = useState(null)
  const [qrDataUrl, setQrDataUrl] = useState('')

  const handleToggleQr = async (code) => {
    if (showQrCode === code) {
      setShowQrCode(null)
      return
    }
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://sowonpray.vercel.app'
    const refUrl = `${origin}/?ref=${code}`
    try {
      const url = await QRCode.toDataURL(refUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#1B1815',
          light: '#FFFFFF',
        },
      })
      setQrDataUrl(url)
      setShowQrCode(code)
    } catch (err) {
      showToast('QR코드를 생성할 수 없습니다.')
    }
  }

  const handleDownloadQr = async (name, code) => {
    if (!qrDataUrl && !code) return
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://sowonpray.vercel.app'
    const refUrl = `${origin}/?ref=${code}`

    try {
      // 고해상도(900x1240) 제주 소원사 다크골드 프리미엄 QR 카드 합성
      const W = 900
      const H = 1240
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')

      const drawRoundedRect = (x, y, w, h, r) => {
        ctx.beginPath()
        ctx.moveTo(x + r, y)
        ctx.lineTo(x + w - r, y)
        ctx.quadraticCurveTo(x + w, y, x + w, y + r)
        ctx.lineTo(x + w, y + h - r)
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
        ctx.lineTo(x + r, y + h)
        ctx.quadraticCurveTo(x, y + h, x, y + h - r)
        ctx.lineTo(x, y + r)
        ctx.quadraticCurveTo(x, y, x + r, y)
        ctx.closePath()
      }

      // 1. 다크골드 배경 그라데이션 + 중앙 은은한 황금빛 후광
      const bgGrad = ctx.createLinearGradient(0, 0, W, H)
      bgGrad.addColorStop(0, '#231C15')
      bgGrad.addColorStop(0.5, '#19140F')
      bgGrad.addColorStop(1, '#120E0B')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, W, H)

      const glow = ctx.createRadialGradient(W / 2, 520, 60, W / 2, 520, 440)
      glow.addColorStop(0, 'rgba(245, 208, 97, 0.16)')
      glow.addColorStop(1, 'rgba(245, 208, 97, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)

      // 2. 고급 이중 황금 테두리 프레임
      drawRoundedRect(32, 32, W - 64, H - 64, 36)
      ctx.strokeStyle = '#C59B27'
      ctx.lineWidth = 3
      ctx.stroke()

      drawRoundedRect(46, 46, W - 92, H - 92, 28)
      ctx.strokeStyle = 'rgba(245, 208, 97, 0.32)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // 3. 상단 엠블럼 & 신도 복덕 인연 타이틀
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      ctx.fillStyle = '#F5D061'
      ctx.font = '700 24px "Noto Serif KR", "Batang", Georgia, serif'
      ctx.fillText('卍   제 주  소 원 사  전 용  Q R', W / 2, 118)

      const displayName = String(name || '소원사').trim()
      ctx.fillStyle = '#FAF8F5'
      ctx.font = '800 44px "Noto Serif KR", "Batang", Georgia, serif'
      ctx.fillText(`${displayName} 님의 복덕 인연 QR`, W / 2, 182)

      // 4. 순백색 고대비 QR 카드 (스캔 인식률 100% 보장)
      const qrBoxSize = 540
      const qrBoxX = (W - qrBoxSize) / 2
      const qrBoxY = 242

      ctx.save()
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
      ctx.shadowBlur = 32
      ctx.shadowOffsetY = 12
      drawRoundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.restore()

      drawRoundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32)
      ctx.strokeStyle = '#D4AF37'
      ctx.lineWidth = 3
      ctx.stroke()

      const hiResQrUrl = await QRCode.toDataURL(refUrl, {
        width: 480,
        margin: 2,
        color: { dark: '#1B1815', light: '#FFFFFF' },
      })

      await new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          ctx.drawImage(img, qrBoxX + 30, qrBoxY + 30, 480, 480)
          resolve()
        }
        img.onerror = reject
        img.src = hiResQrUrl
      })

      // 5. 황금 장식 구분선
      const divY = 842
      const lineGradLeft = ctx.createLinearGradient(140, divY, W / 2 - 28, divY)
      lineGradLeft.addColorStop(0, 'rgba(245, 208, 97, 0)')
      lineGradLeft.addColorStop(1, 'rgba(245, 208, 97, 0.85)')
      ctx.strokeStyle = lineGradLeft
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(140, divY)
      ctx.lineTo(W / 2 - 28, divY)
      ctx.stroke()

      const lineGradRight = ctx.createLinearGradient(W / 2 + 28, divY, W - 140, divY)
      lineGradRight.addColorStop(0, 'rgba(245, 208, 97, 0.85)')
      lineGradRight.addColorStop(1, 'rgba(245, 208, 97, 0)')
      ctx.strokeStyle = lineGradRight
      ctx.beginPath()
      ctx.moveTo(W / 2 + 28, divY)
      ctx.lineTo(W - 140, divY)
      ctx.stroke()

      ctx.fillStyle = '#F5D061'
      ctx.font = '700 24px serif'
      ctx.fillText('◆', W / 2, divY)

      // 6. 제주 소원사 모바일 법당 공식 타이틀 + 안내문
      ctx.fillStyle = '#F5D061'
      ctx.font = '800 42px "Noto Serif KR", "Batang", Georgia, serif'
      ctx.fillText('제주 소원사 모바일 법당', W / 2, 910)

      ctx.fillStyle = '#D6CEC2'
      ctx.font = '500 22px "Pretendard", "Malgun Gothic", sans-serif'
      ctx.fillText('스마트폰 카메라로 QR을 비추시면 인연 법당으로 바로 연결됩니다', W / 2, 964)

      // 7. 전용 초대 링크 고급 필(Pill) 박스
      const pillW = 736
      const pillH = 66
      const pillX = (W - pillW) / 2
      const pillY = 1008

      drawRoundedRect(pillX, pillY, pillW, pillH, 33)
      ctx.fillStyle = 'rgba(245, 208, 97, 0.10)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(245, 208, 97, 0.55)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.fillStyle = '#FDE68A'
      ctx.font = '700 23px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
      ctx.fillText(refUrl, W / 2, pillY + pillH / 2 + 1)

      // 8. 하단 사찰 공식 주소 & 종무소 안내
      ctx.fillStyle = '#9E9282'
      ctx.font = '500 18px "Pretendard", "Malgun Gothic", sans-serif'
      ctx.fillText('제주특별자치도 제주시 죽성서길 75  ·  종무소 064-805-2007', W / 2, 1138)

      const finalDataUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = finalDataUrl
      a.download = `제주소원사_모바일법당_인연QR_${displayName || code}.png`
      a.click()
      showToast('💾 고급 제주 소원사 모바일 법당 QR 카드가 저장되었습니다!')
    } catch (err) {
      // 폴백: 기본 QR 이미지 저장
      const a = document.createElement('a')
      a.href = qrDataUrl
      a.download = `제주소원사_인연QR_${name || code}.png`
      a.click()
      showToast('💾 QR코드 이미지가 저장되었습니다.')
    }
  }

  // 권한 체크 헬퍼 (v2: admin_level 1·2·3등급 기반)
  // - 3등급: 모바일 관제 센터만 접근 (canMobileAdmin)
  // - 2등급: 모바일 관제 센터 + PC 종무소 ERP 전산 (canPcErp)
  // - 1등급: 전체 권한 + 타인 관리자 등급 부여/해제 (isSuperAdmin)
  const canMobileAdmin = canAccessMobileAdmin(currentUser)
  const canPcErp = canAccessPcErp(currentUser)
  const isAgentOrAbove =
    canPcErp ||
    currentUser?.role === 'agent' ||
    currentUser?.role === 'committee_head' ||
    currentUser?.role === 'committee_member' ||
    currentUser?.role === 'temple_admin' ||
    currentUser?.role === 'master'

  const isMaster = isSuperAdmin(currentUser) || currentUser?.role === 'master'
  const isTempleAdmin = canPcErp && !isMaster
  const isMasterOrTempleAdmin = canPcErp
  const isAdmin = canPcErp

  // =========================================================================
  // 📜 [전국 사찰 B2B 모바일법당 제안서 전용 뷰 분기]
  // =========================================================================
  if (isProposalView) {
    return (
      <Suspense fallback={<AdminLoadingFallback />}>
        <ProposalView
          onEnterTemple={() => {
            setIsProposalView(false)
            if (typeof window !== 'undefined') {
              window.history.pushState(null, '', '/')
            }
          }}
        />
      </Suspense>
    )
  }

  // =========================================================================
  // 🏛️ [독립형 종무행정 ERP 풀스크린 데스크톱 모드 분기 - AdminERPView 모듈 호출]
  // =========================================================================
  if (isStandaloneAdmin) {
    return (
      <Suspense fallback={<AdminLoadingFallback />}>
      <AdminERPView
        currentUser={currentUser}
        isMasterOrTempleAdmin={isMasterOrTempleAdmin}
        isMaster={isMaster}
        isTempleAdmin={isTempleAdmin}
        loginIdInput={loginIdInput}
        setLoginIdInput={setLoginIdInput}
        loginPwInput={loginPwInput}
        setLoginPwInput={setLoginPwInput}
        handleLogin={handleLogin}
        handleLogout={handleLogout}
        members={members}
        setMembers={setMembers}
        prayers={prayers}
        setPrayers={setPrayers}
        settlements={settlements}
        setSettlements={setSettlements}
        activeSasiPrayers={activeSasiPrayers}
        filteredSasiPrayers={filteredSasiPrayers}
        isStandaloneAdmin={isStandaloneAdmin}
        setIsStandaloneAdmin={setIsStandaloneAdmin}
        erpTab={erpTab}
        setErpTab={setErpTab}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showToast={showToast}
        adminMemberRoleFilter={adminMemberRoleFilter}
        setAdminMemberRoleFilter={setAdminMemberRoleFilter}
        adminMemberSearchQuery={adminMemberSearchQuery}
        setAdminMemberSearchQuery={setAdminMemberSearchQuery}
        adminMemberSort={adminMemberSort}
        setAdminMemberSort={setAdminMemberSort}
        filteredAdminMembers={filteredAdminMembers}
        businessCardTarget={businessCardTarget}
        setBusinessCardTarget={setBusinessCardTarget}
        editingSettlement={editingSettlement}
        setEditingSettlement={setEditingSettlement}
        excelParsedRows={excelParsedRows}
        setExcelParsedRows={setExcelParsedRows}
        excelPasteText={excelPasteText}
        setExcelPasteText={setExcelPasteText}
        indeungTargetMember={indeungTargetMember}
        setIndeungTargetMember={setIndeungTargetMember}
        individualRecordTargetMember={individualRecordTargetMember}
        setIndividualRecordTargetMember={setIndividualRecordTargetMember}
        isEditingMember={isEditingMember}
        setIsEditingMember={setIsEditingMember}
        isExcelUploading={isExcelUploading}
        setIsExcelUploading={setIsExcelUploading}
        lanternTargetMember={lanternTargetMember}
        setLanternTargetMember={setLanternTargetMember}
        memberEditForm={memberEditForm}
        setMemberEditForm={setMemberEditForm}
        pendingSettlementConfirm={pendingSettlementConfirm}
        setPendingSettlementConfirm={setPendingSettlementConfirm}
        regBelieverAddress={regBelieverAddress}
        setRegBelieverAddress={setRegBelieverAddress}
        regBelieverDharma={regBelieverDharma}
        setRegBelieverDharma={setRegBelieverDharma}
        regBelieverName={regBelieverName}
        setRegBelieverName={setRegBelieverName}
        regBelieverParent={regBelieverParent}
        setRegBelieverParent={setRegBelieverParent}
        regBelieverPhone={regBelieverPhone}
        setRegBelieverPhone={setRegBelieverPhone}
        regFamilyList={regFamilyList}
        setRegFamilyList={setRegFamilyList}
        regPrayerType={regPrayerType}
        setRegPrayerType={setRegPrayerType}
        regWishText={regWishText}
        setRegWishText={setRegWishText}
        sasiPrayedCheckedIds={sasiPrayedCheckedIds}
        setSasiPrayedCheckedIds={setSasiPrayedCheckedIds}
        sasiPrayerTypeTab={sasiPrayerTypeTab}
        setSasiPrayerTypeTab={setSasiPrayerTypeTab}
        selectedMemberDetail={selectedMemberDetail}
        setSelectedMemberDetail={setSelectedMemberDetail}
        settlementItemType={settlementItemType}
        setSettlementItemType={setSettlementItemType}
        settlementMemo={settlementMemo}
        setSettlementMemo={setSettlementMemo}
        settlementPaidAmount={settlementPaidAmount}
        setSettlementPaidAmount={setSettlementPaidAmount}
        settlementPaymentStatus={settlementPaymentStatus}
        setSettlementPaymentStatus={setSettlementPaymentStatus}
        settlementStandardAmount={settlementStandardAmount}
        setSettlementStandardAmount={setSettlementStandardAmount}
        settlementAppliedDate={settlementAppliedDate}
        setSettlementAppliedDate={setSettlementAppliedDate}
        settlementPaidDate={settlementPaidDate}
        setSettlementPaidDate={setSettlementPaidDate}
        settlementPaymentMethod={settlementPaymentMethod}
        setSettlementPaymentMethod={setSettlementPaymentMethod}
        settlementTargetMember={settlementTargetMember}
        setSettlementTargetMember={setSettlementTargetMember}
        showBulsaCategorySheet={showBulsaCategorySheet}
        setShowBulsaCategorySheet={setShowBulsaCategorySheet}
        showBusinessCardModal={showBusinessCardModal}
        setShowBusinessCardModal={setShowBusinessCardModal}
        showIndeungNameplateModal={showIndeungNameplateModal}
        setShowIndeungNameplateModal={setShowIndeungNameplateModal}
        showIndividualRecordPrintModal={showIndividualRecordPrintModal}
        setShowIndividualRecordPrintModal={setShowIndividualRecordPrintModal}
        showSasiPrintModal={showSasiPrintModal}
        setShowSasiPrintModal={setShowSasiPrintModal}
        showSettlementModal={showSettlementModal}
        setShowSettlementModal={setShowSettlementModal}
        executeFinalSettlementRegistration={executeFinalSettlementRegistration}
        getMemberPrayerAndPaymentInfo={getMemberPrayerAndPaymentInfo}
        handleAddFamilyRow={handleAddFamilyRow}
        handleConfirmSettlementPayment={handleConfirmSettlementPayment}
        handleDeleteSettlement={handleDeleteSettlement}
        handleParseExcel={handleParseExcel}
        handleBatchImportExcel={handleBatchImportExcel}
        handleRefundSettlement={handleRefundSettlement}
        handleRegisterFamilyMember={handleRegisterFamilyMember}
        handleRegisterSettlementForMember={handleRegisterSettlementForMember}
        handleRemoveFamilyRow={handleRemoveFamilyRow}
        handleSaveEditedSettlement={handleSaveEditedSettlement}
        handleUpdateFamilyRow={handleUpdateFamilyRow}
        renderBulsaCategorySheet={renderBulsaCategorySheet}
        renderLanternModal={renderLanternModal}
        renderMemberRowCard={renderMemberRowCard}
        toggleSasiPrayedCheck={toggleSasiPrayedCheck}
        handleSaveMemberEdit={handleSaveMemberEdit}
        adminKPIs={adminKPIs}
        currentActiveBeliever={currentActiveBeliever}
        setActiveBelieverCode={setActiveBelieverCode}
        setCurrentUserCode={setCurrentUserCode}
      />
      </Suspense>
    )
  }

  return (
    <div className={`min-h-screen bg-[#12100E] flex justify-center selection:bg-[#C59B27] selection:text-white w-full max-w-full overflow-x-clip ${activeTab === 'admin' ? 'p-0 sm:p-4' : ''}`}>
      {/* 📱 스마트폰 전용 모바일 종무 관제창 (1·2·3등급 전용) */}
      {showMobileAdmin && canMobileAdmin && (
        <Suspense fallback={<AdminLoadingFallback />}>
        <MobileAdminView
          currentUser={currentUser}
          isMasterOrTempleAdmin={isMasterOrTempleAdmin}
          members={members}
          setMembers={setMembers}
          prayers={prayers}
          setPrayers={setPrayers}
          activeSasiPrayers={activeSasiPrayers}
          visits={visits}
          setVisits={setVisits}
          notices={notices}
          setNotices={setNotices}
          supabase={supabase}
          onClose={() => setShowMobileAdmin(false)}
          showToast={showToast}
        />
        </Suspense>
      )}

      {/* 모바일 앱 컨테이너 (일반 탭: 480px, 관리자 탭: PC에서 최대 1280px 와이드 데스크톱 뷰, 대웅전: 몰입형 블랙) */}
      <div className={`w-full min-h-screen ${
        activeTab === 'sanctuary' ? 'bg-black text-[#FAF8F5] pb-16' : 'bg-[#FAF8F5] text-[#231F1C] pb-24'
      } flex flex-col relative shadow-[0_0_50px_rgba(0,0,0,0.8)] border-x border-[#E8DFD1]/30 overflow-x-clip transition-all duration-300 ${
        activeTab === 'admin' ? 'max-w-7xl sm:rounded-3xl sm:border border-[#C59B27]/40 sm:my-2' : 'max-w-[480px]'
      }`}>
        
        {/* 상단 고정 헤더: 제주 소원사 공식 모바일 법당 (대웅전 참배 탭은 법당 자체 헤더 사용) */}
        {activeTab !== 'sanctuary' && (
          <header className="sticky top-0 z-40 bg-[#1B1815]/95 backdrop-blur-md text-[#FAF8F5] px-3.5 py-3 border-b-2 border-[#C59B27]/50 flex items-center justify-between gap-2 shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2D241C] via-[#221C16] to-[#17130F] flex items-center justify-center shadow-[0_0_15px_rgba(245,208,97,0.35)] border border-[#C59B27]/60 p-1 shrink-0" title="제주 소원사 공식 심볼 (황금 연꽃)">
                <svg className="w-full h-full filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M20 5C20 5 15 14.5 15 21C15 23.8 17.2 26 20 26C22.8 26 25 23.8 25 21C25 14.5 20 5 20 5Z" fill="url(#headerGoldLotusGrad)" opacity="0.95" />
                  <path d="M14 12C14 12 7.5 18.5 7.5 23C7.5 26.2 10.2 28 13.2 28C16.2 28 17.8 25.5 17.8 24C17.8 18.5 14 12 14 12Z" fill="url(#headerGoldLotusGrad)" opacity="0.82" />
                  <path d="M26 12C26 12 32.5 18.5 32.5 23C32.5 26.2 29.8 28 26.8 28C23.8 28 22.2 25.5 22.2 24C22.2 18.5 26 12 26 12Z" fill="url(#headerGoldLotusGrad)" opacity="0.82" />
                  <path d="M6.5 22.5C6.5 22.5 2.5 26 2.5 29C2.5 31.2 4.5 33 7.8 33C11.8 33 14.8 29.8 14.8 28C14.8 25.2 6.5 22.5 6.5 22.5Z" fill="url(#headerGoldLotusGrad)" opacity="0.65" />
                  <path d="M33.5 22.5C33.5 22.5 37.5 26 37.5 29C37.5 31.2 35.5 33 32.2 33C28.2 33 25.2 29.8 25.2 28C25.2 25.2 33.5 22.5 33.5 22.5Z" fill="url(#headerGoldLotusGrad)" opacity="0.65" />
                  <path d="M11.5 32C15.2 34.8 24.8 34.8 28.5 32C26.5 34.8 23.5 35.8 20 35.8C16.5 35.8 13.5 34.8 11.5 32Z" fill="url(#headerGoldLotusGrad)" />
                  <defs>
                    <linearGradient id="headerGoldLotusGrad" x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FDE68A" />
                      <stop offset="0.5" stopColor="#F5D061" />
                      <stop offset="1" stopColor="#B6861C" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-serif-kr font-extrabold text-base sm:text-lg tracking-tight text-[#F5D061] whitespace-nowrap">
                    제주 소원사
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#C59B27]/25 text-[#FAF8F5] border border-[#C59B27]/50 font-semibold whitespace-nowrap">
                    모바일 법당
                  </span>
                </div>
                <p className="text-[10.5px] text-[#D6CEC2] truncate">
                  간절한 소원이 이루어지는 기도·불공의 성지
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                playBeomjongSound()
                showToast('🔔 장엄하고 깊은 제주 소원사 범종 소리로 도량을 맑히고 마음을 정화합니다.')
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#2A2520] hover:bg-[#38312A] border border-[#C59B27]/40 text-[#F5D061] text-[11px] font-semibold whitespace-nowrap shrink-0 transition shadow-sm active:scale-95"
              title="제주 소원사 범종 소리 듣기"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#F5D061]" />
              <span>범종</span>
            </button>
          </header>
        )}

        {/* 상단 본인 계정 접속 상태 바 (대웅전 탭 제외) */}
        {activeTab !== 'sanctuary' && (
          <div className="bg-gradient-to-r from-[#26211C] via-[#302922] to-[#26211C] px-3.5 py-2 text-xs text-[#E8DFD1] flex items-center justify-between gap-2 border-b border-[#C59B27]/25">
            {currentUser ? (
              <>
                <div className="flex items-center gap-1.5 min-w-0">
                  <UserCheck className="w-3.5 h-3.5 text-[#F5D061] shrink-0" />
                  <span className="truncate text-[11.5px]">
                    <strong className="text-[#F5D061]">
                      {formatMemberDisplay(currentUser, { withHonorific: true })}
                    </strong>{' '}
                    접속중
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="text-[10.5px] bg-[#C59B27]/25 hover:bg-[#C59B27]/40 text-[#F5D061] border border-[#F5D061]/30 px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap shrink-0 transition cursor-pointer"
                  >
                    내정보 · 전환
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5D061] shrink-0" />
                  <span className="truncate text-[11.5px]">
                    로그인하시면 소원등·사경 공덕이 내 계정에 기록됩니다
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="text-[10.5px] bg-[#F5D061] text-[#1B1815] px-2.5 py-0.5 rounded-full font-bold whitespace-nowrap shrink-0"
                >
                  로그인 / 가입
                </button>
              </>
            )}
          </div>
        )}

        {/* 💬 카카오 최초 신규 가입 시 휴대폰 번호 연동 모달 */}
        {kakaoPendingUser && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border-2 border-[#C59B27] space-y-4 animate-in zoom-in-95 duration-200">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-full bg-[#FAF3DF] border border-[#C59B27] flex items-center justify-center mx-auto text-2xl">
                  🙏
                </div>
                <h3 className="text-lg font-bold text-[#1B1815]">
                  소원사 도량 등록을 환영합니다!
                </h3>
                <p className="text-xs text-[#6B5E51] leading-relaxed">
                  <strong>{kakaoPendingUser.nickname}</strong> 불자님의 대웅전 축원 및 도량 신도 등록을 위해 휴대전화 번호를 입력해 주세요.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-[#3D3630]">
                  휴대전화 번호 (필수)
                </label>
                <input
                  type="tel"
                  autoFocus
                  value={kakaoPhoneInput}
                  onChange={(e) => setKakaoPhoneInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmKakaoPhone()
                  }}
                  placeholder="010-0000-0000"
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF8F5] border border-[#C59B27]/50 text-base font-bold text-[#1B1815] focus:outline-none focus:border-[#C59B27] text-center"
                />
                <p className="text-[11px] text-[#8C8071] text-center">
                  * 초기 비밀번호는 <strong>0000</strong>으로 자동 설정됩니다.
                </p>
              </div>

              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  onClick={handleConfirmKakaoPhone}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#F5D061] to-[#C59B27] text-black font-extrabold text-sm shadow-md hover:brightness-110 transition active:scale-95 cursor-pointer"
                >
                  소원사 모바일법당 입장하기 ▶
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKakaoPendingUser(null)
                    setKakaoPhoneInput('')
                  }}
                  className="w-full py-2 text-xs text-[#8C8071] hover:text-[#1B1815] transition"
                >
                  다음에 하기 (취소)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 알림 배너 (상단에 떴던 선명한 검정 바탕 그대로, 화면 중간에 위치) */}
        {toast && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 pointer-events-none animate-in fade-in duration-200">
            <div
              onClick={() => {
                if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
                setToast(null)
              }}
              style={{ backgroundColor: '#1E1914' }}
              className="w-full max-w-[440px] text-[#FAF8F5] border-2 border-[#F5D061] p-3.5 sm:p-4 rounded-2xl shadow-[0_15px_60px_rgba(0,0,0,0.9)] leading-relaxed flex items-center justify-between gap-3 pointer-events-auto cursor-pointer transition hover:border-[#FFE27A]"
              title="터치하면 닫힙니다"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F5D061] to-[#C59B27] flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(245,208,97,0.4)] text-[#1B1815]">
                  <Sparkles className="w-5 h-5 fill-current" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#F5D061] font-extrabold tracking-wider uppercase font-serif-kr">
                    제주 소원사 도량 안내
                  </span>
                  <div className="font-bold text-xs sm:text-sm text-[#FFFDF7] leading-snug break-keep mt-0.5">
                    {toast}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
                  setToast(null)
                }}
                className="text-xs font-bold text-[#E8DFD1] hover:text-[#F5D061] py-1 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition shrink-0"
              >
                닫기
              </button>
            </div>
          </div>
        )}

        {/* ==================== 1. 신행홈 탭 ==================== */}
        {activeTab === 'home' && (
          <HomeTab
            heroSlideIdx={heroSlideIdx}
            setHeroSlideIdx={setHeroSlideIdx}
            HERO_SLIDES={HERO_SLIDES}
            setActiveTab={setActiveTab}
            playSingingBowlSound={playSingingBowlSound}
            getTodayLunarAndJaeil={getTodayLunarAndJaeil}
            handleShareDailyQuote={handleShareDailyQuote}
            DAILY_QUOTES={DAILY_QUOTES}
            quoteIdx={quoteIdx}
            setQuoteIdx={setQuoteIdx}
            autoVoiceEnabled={autoVoiceEnabled}
            speakingId={speakingId}
            startSpeech={startSpeech}
            toggleSpeech={toggleSpeech}
            showToast={showToast}
            healingAudioTrack={healingAudioTrack}
            setHealingAudioTrack={setHealingAudioTrack}
            HEALING_AUDIO_TRACKS={HEALING_AUDIO_TRACKS}
            isHealingPlaying={isHealingPlaying}
            handleToggleHealingPlay={handleToggleHealingPlay}
            isPlayerExpanded={isPlayerExpanded}
            setIsPlayerExpanded={setIsPlayerExpanded}
            showFullAudioModal={showFullAudioModal}
            setShowFullAudioModal={setShowFullAudioModal}
            sleepTimerMinutes={sleepTimerMinutes}
            sleepTimerSecondsLeft={sleepTimerSecondsLeft}
            handleSetSleepTimer={handleSetSleepTimer}
            playMoktakSound={playMoktakSound}
            setShow108MoktakModal={setShow108MoktakModal}
            notices={notices}
            activeNoticeIdx={activeNoticeIdx}
            setActiveNoticeIdx={setActiveNoticeIdx}
            setSelectedNotice={setSelectedNotice}
            setShowNoticeModal={setShowNoticeModal}
            setShowNoticeListModal={setShowNoticeListModal}
            currentUser={currentUser}
            wishName={wishName}
            setWishName={setWishName}
            wishPhone={wishPhone}
            setWishPhone={setWishPhone}
            showVisitForm={showVisitForm}
            setShowVisitForm={setShowVisitForm}
            visitDate={visitDate}
            setVisitDate={setVisitDate}
            visitTime={visitTime}
            setVisitTime={setVisitTime}
            VISIT_TIME_SLOTS={VISIT_TIME_SLOTS}
            visitHeadcount={visitHeadcount}
            setVisitHeadcount={setVisitHeadcount}
            visitPurpose={visitPurpose}
            setVisitPurpose={setVisitPurpose}
            visitMemo={visitMemo}
            setVisitMemo={setVisitMemo}
            handleVisitSubmit={handleVisitSubmit}
            handle108MoktakTap={handle108MoktakTap}
            isHealingVoiceOn={isHealingVoiceOn}
            setShowSanctuaryModal={setShowSanctuaryModal}
            setShowMeritCertModal={setShowMeritCertModal}
            setMeritCertType={setMeritCertType}
            handleShareMyLantern={handleShareMyLantern}
            lanternData={lanternData}
            userLanternStats={userLanternStats}
          />
        )}

        {/* ==================== 1-B. 불사안내 (생전예수재·위패·삼성각·기도 통합 신청) 탭 ==================== */}
        {activeTab === 'bulsa' && (
          <BulsaTab
            wishName={wishName}
            setWishName={setWishName}
            wishTarget={wishTarget}
            setWishTarget={setWishTarget}
            wishPhone={wishPhone}
            setWishPhone={setWishPhone}
            wishCategory={wishCategory}
            setWishCategory={setWishCategory}
            wishText={wishText}
            setWishText={setWishText}
            showBulsaCategorySheet={showBulsaCategorySheet}
            setShowBulsaCategorySheet={setShowBulsaCategorySheet}
            tossPayMethod={tossPayMethod}
            setTossPayMethod={setTossPayMethod}
            customPayAmount={customPayAmount}
            setCustomPayAmount={setCustomPayAmount}
            currentUser={currentUser}
            playMoktakSound={playMoktakSound}
            showToast={showToast}
            handleTossTestPayment={handleTossTestPayment}
            handlePrayerSubmit={handlePrayerSubmit}
            PRAYER_CATEGORY_TEMPLATES={PRAYER_CATEGORY_TEMPLATES}
          />
        )}

        {/* ==================== 2. 디지털 소원등 탭 (7일 정진 축원 시스템) ==================== */}
        {activeTab === 'lantern' && (
          <LanternTab
            isLanternLit={isLanternLit}
            lanternData={lanternData}
            wishName={wishName}
            setWishName={setWishName}
            wishPhone={wishPhone}
            setWishPhone={setWishPhone}
            wishCategory={wishCategory}
            setWishCategory={setWishCategory}
            wishTarget={wishTarget}
            setWishTarget={setWishTarget}
            wishText={wishText}
            setWishText={setWishText}
            wishBirthDate={wishBirthDate}
            setWishBirthDate={setWishBirthDate}
            wishLunarSolar={wishLunarSolar}
            setWishLunarSolar={setWishLunarSolar}
            currentUser={currentUser}
            prayers={prayers}
            handlePrayerSubmit={handlePrayerSubmit}
            handleSelectWishCategory={handleSelectWishCategory}
            playMoktakSound={playMoktakSound}
            setActiveTab={setActiveTab}
            showAllRecentLanterns={showAllRecentLanterns}
            setShowAllRecentLanterns={setShowAllRecentLanterns}
            getSasiDisplayInfo={getSasiDisplayInfo}
            formatPrayerDate={formatPrayerDate}
            handleLanternClick={handleLanternClick}
            isLanternExpired={isLanternExpired}
            userLanternStats={userLanternStats}
            PRAYER_CATEGORY_TEMPLATES={PRAYER_CATEGORY_TEMPLATES}
            showToast={showToast}
            referralCode={referralCode}
          />
        )}

        {/* ==================== 2-B. 대웅전 참배 (삼존불 108배·목탁·염주 수행) 탭 ==================== */}
        {activeTab === 'sanctuary' && (
          <SowonsaSanctuaryModal
            isEmbeddedTab={true}
            isOpen={true}
            currentUser={currentUser}
            onAddMerit={addMerit}
            onAwardSanctuary={(res) => {
              if (res && typeof res.balance === 'number' && currentUser?.code) {
                setMembers((prev) => prev.map((m) => (m.code === currentUser.code ? { ...m, merit_count: res.balance } : m)))
                setTodayLedger((prev) => ({ ...prev, sanctuary: (Number(prev.sanctuary) || 0) + (res.earned || 0) }))
              }
              setSanctuaryDailyVersion((v) => v + 1)
            }}
            handleShareSanctuary={handleShareSanctuary}
            showToast={showToast}
            onClose={() => {
              setActiveTab('home')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onOpenLantern={() => {
              setActiveTab('lantern')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}

        {/* ==================== 3. 사경 · 불교명언 · 경전공부 · 지혜퀴즈 탭 ==================== */}
        {activeTab === 'sutra' && (
          <SutraTab
            currentUser={currentUser}
            setMeritCertType={setMeritCertType}
            setShowMeritCertModal={setShowMeritCertModal}
            currentMeritCount={currentMeritCount}
            userMeritReward={userMeritReward}
            playSingingBowlSound={playSingingBowlSound}
            showToast={showToast}
            sutraSubTab={sutraSubTab}
            setSutraSubTab={setSutraSubTab}
            SUTRA_LIST={SUTRA_LIST}
            selectedSutraIdx={selectedSutraIdx}
            setSelectedSutraIdx={setSelectedSutraIdx}
            sutraInput={sutraInput}
            setSutraInput={setSutraInput}
            sutraCompleted={sutraCompleted}
            setSutraCompleted={setSutraCompleted}
            autoVoiceEnabled={autoVoiceEnabled}
            speakingId={speakingId}
            startSpeech={startSpeech}
            toggleSpeech={toggleSpeech}
            currentSutra={currentSutra}
            handleSutraChange={handleSutraChange}
            handleTouchStepSutra={handleTouchStepSutra}
            selectedLotusIdx={selectedLotusIdx}
            setSelectedLotusIdx={setSelectedLotusIdx}
            LOTUS_FORTUNES={LOTUS_FORTUNES}
            addMerit={addMerit}
            playMoktakSound={playMoktakSound}
            moktakCount={moktakCount}
            handleMoktakTap={handleMoktakTap}
            selectedMoodId={selectedMoodId}
            setSelectedMoodId={setSelectedMoodId}
            WISDOM_BY_MOOD={WISDOM_BY_MOOD}
            lessonBatchIdx={lessonBatchIdx}
            setLessonBatchIdx={setLessonBatchIdx}
            showAllLessons={showAllLessons}
            setShowAllLessons={setShowAllLessons}
            selectedLessonIdx={selectedLessonIdx}
            setSelectedLessonIdx={setSelectedLessonIdx}
            SUTRA_STUDY_LESSONS={SUTRA_STUDY_LESSONS}
            completedLessons={completedLessons}
            setCompletedLessons={setCompletedLessons}
            quizIndex={quizIndex}
            setQuizIndex={setQuizIndex}
            quizSelectedOption={quizSelectedOption}
            setQuizSelectedOption={setQuizSelectedOption}
            solvedQuizIds={solvedQuizIds}
            setSolvedQuizIds={setSolvedQuizIds}
            BUDDHIST_QUIZZES={BUDDHIST_QUIZZES}
          />
        )}

        {/* ==================== 🪪 나의 소원사 모바일 전자명함 전용 전체화면 탭 ==================== */}
        {activeTab === 'card' && (
          <MobileCardTab
            setActiveTab={setActiveTab}
            businessCardTarget={businessCardTarget}
            currentUser={currentUser}
            members={members}
            showToast={showToast}
          />
        )}

                {activeTab === 'profile' && (
          <ProfileTab
            handleKakaoAuthLogin={handleKakaoAuthLogin}
            isMaster={isMaster}
            isMasterOrTempleAdmin={isMasterOrTempleAdmin}
            setShowMobileAdmin={setShowMobileAdmin}
            currentUser={currentUser}
            showTestAccountSwitch={showTestAccountSwitch}
            setShowTestAccountSwitch={setShowTestAccountSwitch}
            handleLogout={handleLogout}
            setCurrentUserCode={setCurrentUserCode}
            showToast={showToast}
            authMode={authMode}
            setAuthMode={setAuthMode}
            loginIdInput={loginIdInput}
            setLoginIdInput={setLoginIdInput}
            loginPwInput={loginPwInput}
            setLoginPwInput={setLoginPwInput}
            showLoginPw={showLoginPw}
            setShowLoginPw={setShowLoginPw}
            rememberLogin={rememberLogin}
            setRememberLogin={setRememberLogin}
            handleLogin={handleLogin}
            getExpectedPwForId={getExpectedPwForId}
            signupName={signupName}
            setSignupName={setSignupName}
            signupPhone={signupPhone}
            setSignupPhone={setSignupPhone}
            signupPw={signupPw}
            setSignupPw={setSignupPw}
            signupDharmaName={signupDharmaName}
            setSignupDharmaName={setSignupDharmaName}
            signupBirthDate={signupBirthDate}
            setSignupBirthDate={setSignupBirthDate}
            signupLunarSolar={signupLunarSolar}
            setSignupLunarSolar={setSignupLunarSolar}
            signupAddress={signupAddress}
            setSignupAddress={setSignupAddress}
            signupFamilyMemo={signupFamilyMemo}
            setSignupFamilyMemo={setSignupFamilyMemo}
            handleSignup={handleSignup}
            setActiveTab={setActiveTab}
            onOpenSanctuary={() => setShowSanctuaryModal(true)}
            isAgentOrAbove={isAgentOrAbove}
            userMeritReward={userMeritReward}
            isRewardDetailOpen={isRewardDetailOpen}
            setIsRewardDetailOpen={setIsRewardDetailOpen}
            setMeritCertType={setMeritCertType}
            setShowMeritCertModal={setShowMeritCertModal}
            prayers={prayers}
            getSasiDisplayInfo={getSasiDisplayInfo}
            isProfileEditOpen={isProfileEditOpen}
            setIsProfileEditOpen={setIsProfileEditOpen}
            profileForm={profileForm}
            setProfileForm={setProfileForm}
            handleSaveProfile={handleSaveProfile}
            members={members}
            infoAffiliatedMode={infoAffiliatedMode}
            setInfoAffiliatedMode={setInfoAffiliatedMode}
            recentMembersFilter={recentMembersFilter}
            setRecentMembersFilter={setRecentMembersFilter}
            showAllRecentMembers={showAllRecentMembers}
            setShowAllRecentMembers={setShowAllRecentMembers}
            OrganizationTreeView={OrganizationTreeView}
            formatRelativeOrDate={formatRelativeOrDate}
            getMemberPrayerAndPaymentInfo={getMemberPrayerAndPaymentInfo}
            handleCopyRefLink={handleCopyRefLink}
            handleShareKakao={handleShareKakao}
            handleToggleQr={handleToggleQr}
            showQrCode={showQrCode}
            qrDataUrl={qrDataUrl}
            handleDownloadQr={handleDownloadQr}
            setShow108MoktakModal={setShow108MoktakModal}
            userLanternStats={userLanternStats}
            settlements={settlements}
            isLanternLit={isLanternLit}
            lanternData={lanternData}
            setShowQrCode={setShowQrCode}
            currentUserBelieversCount={currentUserBelieversCount}
            currentUserWipaeCount={currentUserWipaeCount}
            recentAffiliatedMembers={recentAffiliatedMembers}
          />
        )}

        {/* ==================== 5. 포교사(파트너 전산) 탭 ==================== */}
        {activeTab === 'agent' && isAgentOrAbove && (
          <AgentTab
            setActiveTab={setActiveTab}
            activeAgent={activeAgent}
            isMasterOrTempleAdmin={isMasterOrTempleAdmin}
            selectedAgentCode={selectedAgentCode}
            setSelectedAgentCode={setSelectedAgentCode}
            agents={agents}
            myAffiliatedMembers={myAffiliatedMembers}
            handleCopyRefLink={handleCopyRefLink}
            handleToggleQr={handleToggleQr}
            showQrCode={showQrCode}
            setBusinessCardTarget={setBusinessCardTarget}
            setShowBusinessCardModal={setShowBusinessCardModal}
            qrDataUrl={qrDataUrl}
            handleDownloadQr={handleDownloadQr}
            agentViewMode={agentViewMode}
            setAgentViewMode={setAgentViewMode}
            OrganizationTreeView={OrganizationTreeView}
            members={members}
            isAgentPrayerListExpanded={isAgentPrayerListExpanded}
            setIsAgentPrayerListExpanded={setIsAgentPrayerListExpanded}
            agentPrayerSearchQuery={agentPrayerSearchQuery}
            setAgentPrayerSearchQuery={setAgentPrayerSearchQuery}
            prayers={prayers}
            formatPrayerDate={formatPrayerDate}
            isAgentVisitListExpanded={isAgentVisitListExpanded}
            setIsAgentVisitListExpanded={setIsAgentVisitListExpanded}
            visits={visits}
            showToast={showToast}
            setVisits={setVisits}
          />
        )}

        {/* ==================== 6. 총괄정산 & 회원관리 (사찰 최고대표 및 총괄 마스터 전산) 탭 ==================== */}
        {activeTab === 'admin' && isMasterOrTempleAdmin && (
          <AdminTab
            activeSasiPrayers={activeSasiPrayers}
            adminKPIs={adminKPIs}
            adminMemberRoleFilter={adminMemberRoleFilter}
            adminMemberSearchQuery={adminMemberSearchQuery}
            adminMemberSort={adminMemberSort}
            adminMemberViewMode={adminMemberViewMode}
            adminNewDharma={adminNewDharma}
            adminNewName={adminNewName}
            adminNewParent={adminNewParent}
            adminNewPhone={adminNewPhone}
            adminNewRole={adminNewRole}
            adminRegMode={adminRegMode}
            agents={agents}
            currentUser={currentUser}
            excelParsedRows={excelParsedRows}
            excelPasteText={excelPasteText}
            filteredAdminMembers={filteredAdminMembers}
            filteredSettlements={filteredSettlements}
            getMemberPrayerAndPaymentInfo={getMemberPrayerAndPaymentInfo}
            getRecommenderName={getRecommenderName}
            handleAddFamilyRow={handleAddFamilyRow}
            handleAddSettlement={handleAddSettlement}
            handleAdminAddMember={handleAdminAddMember}
            handleBatchImportExcel={handleBatchImportExcel}
            handleCopySettlementsReport={handleCopySettlementsReport}
            handleParseExcel={handleParseExcel}
            handleRegisterFamilyMember={handleRegisterFamilyMember}
            handleRemoveFamilyRow={handleRemoveFamilyRow}
            handleToggleSettlementStatus={handleToggleSettlementStatus}
            handleUpdateFamilyRow={handleUpdateFamilyRow}
            isExcelUploading={isExcelUploading}
            isLanternActive={isLanternActive}
            isTempleAdmin={isTempleAdmin}
            members={members}
            regBelieverAddress={regBelieverAddress}
            regBelieverDharma={regBelieverDharma}
            regBelieverName={regBelieverName}
            regBelieverParent={regBelieverParent}
            regBelieverPhone={regBelieverPhone}
            regFamilyList={regFamilyList}
            regPrayerType={regPrayerType}
            regWishText={regWishText}
            sasiPrayedCheckedIds={sasiPrayedCheckedIds}
            setActiveTab={setActiveTab}
            setAdminMemberRoleFilter={setAdminMemberRoleFilter}
            setAdminMemberSearchQuery={setAdminMemberSearchQuery}
            setAdminMemberSort={setAdminMemberSort}
            setAdminMemberViewMode={setAdminMemberViewMode}
            setAdminNewDharma={setAdminNewDharma}
            setAdminNewName={setAdminNewName}
            setAdminNewParent={setAdminNewParent}
            setAdminNewPhone={setAdminNewPhone}
            setAdminNewRole={setAdminNewRole}
            setAdminRegMode={setAdminRegMode}
            setExcelPasteText={setExcelPasteText}
            setMembers={setMembers}
            setRegBelieverAddress={setRegBelieverAddress}
            setRegBelieverDharma={setRegBelieverDharma}
            setRegBelieverName={setRegBelieverName}
            setRegBelieverParent={setRegBelieverParent}
            setRegBelieverPhone={setRegBelieverPhone}
            setRegPrayerType={setRegPrayerType}
            setRegWishText={setRegWishText}
            setSelectedMemberDetail={setSelectedMemberDetail}
            setSettlementAgentFilter={setSettlementAgentFilter}
            setSettlementStatusFilter={setSettlementStatusFilter}
            setShowSasiPrintModal={setShowSasiPrintModal}
            setSimAmount={setSimAmount}
            setSimBelieverName={setSimBelieverName}
            setSimItemType={setSimItemType}
            settlementAgentFilter={settlementAgentFilter}
            settlementStatusFilter={settlementStatusFilter}
            settlements={settlements}
            showToast={showToast}
            simAgentCode={simAgentCode}
            simAmount={simAmount}
            simBelieverName={simBelieverName}
            simItemType={simItemType}
            templeFund={templeFund}
            totalAdmins={totalAdmins}
            totalAgents={totalAgents}
            totalBelievers={totalBelievers}
            totalMembers={totalMembers}
            totalPrayersCount={totalPrayersCount}
            totalSettlementAmount={totalSettlementAmount}
          />
        )}

        {/* 🪷 사시예불 축원 원만회향 안내 팝업 (오전 11시 이후 소원등 신청 신도님 본인에게만 감동 노출) */}
        <HoehangModal
          data={hoehangModalData}
          hoehangDismissedRef={hoehangDismissedRef}
          formatLocalDateKey={formatLocalDateKey}
          onClose={() => setHoehangModalData(null)}
        />

        <AlreadyLitModal
          data={alreadyLitModalData}
          getSasiDisplayInfo={getSasiDisplayInfo}
          userLanternStats={userLanternStats}
          onClose={() => setAlreadyLitModalData(null)}
          onGoToLantern={() => {
            setAlreadyLitModalData(null)
            setActiveTab('lantern')
            setTimeout(() => {
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }, 60)
          }}
        />

        {/* 축원 완료 모달 (선택한 종목에 맞춰 100% 맞춤 렌더링) */}
        <PrayerSuccessModal
          isOpen={showSuccessModal}
          wishCategory={wishCategory}
          wishText={wishText}
          wishName={wishName}
          wishTarget={wishTarget}
          wishPhone={wishPhone}
          computeSasiSchedule={computeSasiSchedule}
          getSasiDisplayInfo={getSasiDisplayInfo}
          onCancel={handleCancelSubmittedPrayer}
          onConfirm={() => handleConfirmSubmittedPrayer({ closeModal: true })}
        />

        {/* 도량 방문 & 사찰 공양(식사) 사전 예약 확인 모달 */}
        <VisitSuccessModal
          isOpen={showVisitSuccessModal}
          pendingVisitDraftRef={pendingVisitDraftRef}
          wishName={wishName}
          wishPhone={wishPhone}
          visitDate={visitDate}
          visitTime={visitTime}
          visitHeadcount={visitHeadcount}
          visitPurpose={visitPurpose}
          visitMemo={visitMemo}
          currentUser={currentUser}
          referralCode={referralCode}
          onCancel={handleCancelSubmittedVisit}
          onConfirm={(closeModal) => handleConfirmSubmittedVisit({ closeModal })}
          showToast={showToast}
        />

        {/* 사경 회향 공덕장 (황금 인증서) 모달 */}
        <MeritCertModal
          isOpen={showMeritCertModal}
          onClose={() => setShowMeritCertModal(false)}
          meritCertRef={meritCertRef}
          meritCertType={meritCertType}
          currentUser={currentUser}
          lanternData={lanternData}
          userLanternStats={userLanternStats}
          currentSutra={currentSutra}
          onShareLantern={handleShareMyLantern}
          showToast={showToast}
        />

        {/* 🪷 모바일/PC 공용 불사·위패 종목 선택 바텀시트 */}
        {showBulsaCategorySheet && renderBulsaCategorySheet()}

        {/* ==================== 📢 도량 공지사항 상세 모달 (한지 카드 스타일) ==================== */}
        <NoticeDetailModal
          isOpen={showNoticeModal}
          notice={selectedNotice}
          onClose={() => setShowNoticeModal(false)}
        />

        <NoticeListModal
          isOpen={showNoticeListModal}
          notices={notices}
          onClose={() => setShowNoticeListModal(false)}
          onSelectNotice={(n) => {
            setSelectedNotice(n)
            setShowNoticeListModal(false)
            setShowNoticeModal(true)
          }}
        />

        <UnifiedAdminModal
          isOpen={showUnifiedAdminModal}
          onClose={() => setShowUnifiedAdminModal(false)}
          activeAgent={activeAgent}
          activeSasiPrayers={activeSasiPrayers}
          adminMemberRoleFilter={adminMemberRoleFilter}
          adminMemberSearchQuery={adminMemberSearchQuery}
          adminNoticeCategory={adminNoticeCategory}
          adminNoticeContent={adminNoticeContent}
          adminNoticeCtaLabel={adminNoticeCtaLabel}
          adminNoticeTargetTab={adminNoticeTargetTab}
          adminNoticeTitle={adminNoticeTitle}
          agents={agents}
          currentUser={currentUser}
          filteredAffiliatedMembers={filteredAffiliatedMembers}
          getRecommenderName={getRecommenderName}
          handleAddSettlement={handleAddSettlement}
          handleCopyRefLink={handleCopyRefLink}
          handleDownloadQr={handleDownloadQr}
          handleToggleQr={handleToggleQr}
          isMaster={isMaster}
          isMasterOrTempleAdmin={isMasterOrTempleAdmin}
          isTempleAdmin={isTempleAdmin}
          members={members}
          myAffiliatedMembers={myAffiliatedMembers}
          notices={notices}
          prayers={prayers}
          qrDataUrl={qrDataUrl}
          selectedAgentCode={selectedAgentCode}
          setAdminMemberRoleFilter={setAdminMemberRoleFilter}
          setAdminMemberSearchQuery={setAdminMemberSearchQuery}
          setAdminNoticeCategory={setAdminNoticeCategory}
          setAdminNoticeContent={setAdminNoticeContent}
          setAdminNoticeCtaLabel={setAdminNoticeCtaLabel}
          setAdminNoticeTargetTab={setAdminNoticeTargetTab}
          setAdminNoticeTitle={setAdminNoticeTitle}
          setBusinessCardTarget={setBusinessCardTarget}
          setNotices={setNotices}
          setSelectedAgentCode={setSelectedAgentCode}
          setSelectedMemberDetail={setSelectedMemberDetail}
          setShowBusinessCardModal={setShowBusinessCardModal}
          setShowMemberPrintModal={setShowMemberPrintModal}
          setShowSasiPrintModal={setShowSasiPrintModal}
          setShowUnifiedAdminModal={setShowUnifiedAdminModal}
          setSimAmount={setSimAmount}
          setSimBelieverName={setSimBelieverName}
          setSimItemType={setSimItemType}
          settlements={settlements}
          showQrCode={showQrCode}
          showToast={showToast}
          simAgentCode={simAgentCode}
          simAmount={simAmount}
          simBelieverName={simBelieverName}
          simItemType={simItemType}
          visits={visits}
        />

        {/* ==================== 소원사 모바일법당 공식 A4 인쇄 모달 (회원명부 & 사시예불 축원) ==================== */}
        <MemberDirectoryPrintModal
          isOpen={showMemberPrintModal}
          onClose={() => setShowMemberPrintModal(false)}
          members={members}
          filteredPrintMembers={filteredPrintMembers}
          memberPrintRoleFilter={memberPrintRoleFilter}
          setMemberPrintRoleFilter={setMemberPrintRoleFilter}
          memberPrintSearchQuery={memberPrintSearchQuery}
          setMemberPrintSearchQuery={setMemberPrintSearchQuery}
        />
        <SasiPrayerPrintModal
          isOpen={showSasiPrintModal}
          onClose={() => setShowSasiPrintModal(false)}
          activeSasiPrayers={activeSasiPrayers}
          filteredSasiPrayers={filteredSasiPrayers}
          sasiPrayedCheckedIds={sasiPrayedCheckedIds}
          toggleSasiPrayedCheck={toggleSasiPrayedCheck}
          sasiPrayerTypeTab={sasiPrayerTypeTab}
          setSasiPrayerTypeTab={setSasiPrayerTypeTab}
          members={members}
        />

                {/* ==================== 10만 신도 고속 검색: 회원 상세 정보 & 가족 사주 관리 모달 ==================== */}
        <MemberDetailModal
          isOpen={!!selectedMemberDetail}
          member={selectedMemberDetail}
          onClose={() => setSelectedMemberDetail(null)}
          isEditingMember={isEditingMember}
          setIsEditingMember={setIsEditingMember}
          memberEditForm={memberEditForm}
          setMemberEditForm={setMemberEditForm}
          onSaveMemberEdit={handleSaveMemberEdit}
          prayers={prayers}
          settlements={settlements}
          members={members}
          getMemberPrayerAndPaymentInfo={getMemberPrayerAndPaymentInfo}
          onOpenIndividualRecordPrint={(m) => {
            setIndividualRecordTargetMember(m)
            setShowIndividualRecordPrintModal(true)
          }}
          onOpenIndeungPrint={(m) => {
            setIndeungTargetMember(m)
            setShowIndeungNameplateModal(true)
          }}
          onOpenSettlement={(m) => {
            setSettlementTargetMember(m)
            setShowSettlementModal(true)
          }}
        />
        <SettlementModal
          isOpen={showSettlementModal && !!settlementTargetMember}
          member={settlementTargetMember}
          onClose={() => {
            setShowSettlementModal(false)
            setSettlementTargetMember(null)
          }}
          members={members}
          settlementItemType={settlementItemType}
          setSettlementItemType={setSettlementItemType}
          settlementStandardAmount={settlementStandardAmount}
          setSettlementStandardAmount={setSettlementStandardAmount}
          settlementPaidAmount={settlementPaidAmount}
          setSettlementPaidAmount={setSettlementPaidAmount}
          settlementPaymentStatus={settlementPaymentStatus}
          setSettlementPaymentStatus={setSettlementPaymentStatus}
          settlementMemo={settlementMemo}
          setSettlementMemo={setSettlementMemo}
          onSubmit={handleRegisterSettlementForMember}
          onOpenCategorySheet={() => setShowBulsaCategorySheet(true)}
        />
        <SettlementEditModal
          isOpen={!!editingSettlement}
          settlement={editingSettlement}
          setEditingSettlement={setEditingSettlement}
          onClose={() => setEditingSettlement(null)}
          onSave={handleSaveEditedSettlement}
          onRefund={handleRefundSettlement}
          onDelete={handleDeleteSettlement}
        />
        <SettlementConfirmModal
          isOpen={!!pendingSettlementConfirm}
          data={pendingSettlementConfirm}
          onClose={() => setPendingSettlementConfirm(null)}
          onConfirm={(data) => executeFinalSettlementRegistration(data)}
          settlementItemType={settlementItemType}
          settlementPaymentStatus={settlementPaymentStatus}
        />
        <BusinessCardModal
          isOpen={showBusinessCardModal}
          isModal={true}
          member={businessCardTarget || currentUser || members.find((m) => m.code === '33065540')}
          onClose={() => setShowBusinessCardModal(false)}
          onNavigateTab={(tab) => setActiveTab(tab)}
          showToast={showToast}
        />
        <IndividualRecordPrintModal
          isOpen={showIndividualRecordPrintModal}
          onClose={() => setShowIndividualRecordPrintModal(false)}
          member={individualRecordTargetMember}
          prayers={prayers}
          settlements={settlements}
        />
        <IndeungNameplatePrintModal
          isOpen={showIndeungNameplateModal}
          onClose={() => setShowIndeungNameplateModal(false)}
          member={indeungTargetMember}
        />

        {/* 통합 공식 푸터 ([신행홈] 탭에서만 노출 · 장식 없는 미니멀 타이포그래피) */}
        {activeTab === 'home' && (
          <footer className="px-4 py-5 text-center text-[11px] text-[#786E63] border-t border-[#EAE2D3] space-y-2">
            <div className="space-y-0.5 leading-relaxed">
              <div className="font-serif-kr font-bold text-[#231F1C] text-sm tracking-wide">
                제주 소원사
              </div>
              <p className="text-[11px] text-[#6E655C]">
                제주특별자치도 제주시 죽성서길 75 (오등동 935)
              </p>
              <p className="text-[11px] text-[#5C5349]">
                종무소 <a href="tel:064-805-2007" className="hover:text-[#8A6510]">064-805-2007</a> · <a href="tel:010-4912-1083" className="hover:text-[#8A6510]">010-4912-1083</a>
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <a
                href="https://pf.kakao.com/_dNdmX/friend"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FEE500] hover:brightness-95 text-[#191919] font-extrabold text-[11px] shadow-xs transition"
              >
                <span>💬</span>
                <span>카톡 채널 추가</span>
              </a>
              <a
                href="https://pf.kakao.com/_dNdmX/chat"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-[#FAF6EE] text-[#3B3228] border border-[#DDD4C4] font-bold text-[11px] shadow-xs transition"
              >
                <span>🙏</span>
                <span>1:1 종무소 카톡 문의</span>
              </a>
            </div>
            <div className="space-y-0.5 pt-1">
              <p className="text-[10.5px] font-semibold text-[#5C5349]">
                전산 개발 및 총괄: 제주AI파트너
              </p>
              <p className="tracking-wider text-[#9A8F82] text-[10px]">
                Platform © Jeju AI Partner. All rights reserved.
              </p>
            </div>
          </footer>
        )}

        {/* 🪵 [제주 소원사 108 목탁 멍 & 손안의 염주 정진 모달] (산사 sansa.kr 벤치마킹 킬러 기능) */}
        <Moktak108Modal
          isOpen={show108MoktakModal}
          onClose={() => {
            setIsAutoMoktakOn(false)
            setShow108MoktakModal(false)
          }}
          is108Completed={is108Completed}
          setIs108Completed={setIs108Completed}
          moktak108Count={moktak108Count}
          moktakRipples={moktakRipples}
          moktakFloatingTexts={moktakFloatingTexts}
          isMoktakAnimating={isMoktakAnimating}
          isAutoMoktakOn={isAutoMoktakOn}
          setIsAutoMoktakOn={setIsAutoMoktakOn}
          onTap={handle108MoktakTap}
          onReset={handleReset108Moktak}
          onShare108Merit={handleShare108Merit}
          onGoToLantern={() => {
            setShow108MoktakModal(false)
            setActiveTab('lantern')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          currentUser={currentUser}
          showToast={showToast}
        />

        {/* 24시간 힐링 법음관 전체 화면 모달창 */}
        <FullAudioModal
          isOpen={showFullAudioModal}
          onClose={() => setShowFullAudioModal(false)}
          healingAudioTrack={healingAudioTrack}
          isHealingPlaying={isHealingPlaying}
          sleepTimerMinutes={sleepTimerMinutes}
          sleepTimerSecondsLeft={sleepTimerSecondsLeft}
          onTogglePlay={handleToggleHealingPlay}
          onSetSleepTimer={handleSetSleepTimer}
        />

        {/* ==================== 💳 토스페이먼츠 통합 결제창 모달 (간편결제 + 일반카드 + 할부 + 계좌이체 + 가상계좌) ==================== */}
        <TossCheckoutModal
          isOpen={showTossCheckoutModal}
          onClose={() => setShowTossCheckoutModal(false)}
          wishCategory={wishCategory}
          wishName={wishName}
          customPayAmount={customPayAmount}
          tossPayMethod={tossPayMethod}
          setTossPayMethod={setTossPayMethod}
          tossSelectedEasyPay={tossSelectedEasyPay}
          setTossSelectedEasyPay={setTossSelectedEasyPay}
          tossInstallment={tossInstallment}
          setTossInstallment={setTossInstallment}
          tossBank={tossBank}
          setTossBank={setTossBank}
          tossAgreed={tossAgreed}
          setTossAgreed={setTossAgreed}
          onConfirmPayment={handleConfirmTossSimulatedPayment}
        />

        
        {/* 24시 AI 종무소 안내 챗봇 (독립 모듈) */}
        <AiJongmusoChat activeTab={activeTab} onNavigateTab={setActiveTab} />

        {/* 하단 네비게이션 바 (제주 소원사 정통 신행 6대 메뉴 바 - 대웅전 참배 & 연등·사경·불사 통합) */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#14110E]/95 backdrop-blur-md border-t border-[#C59B27]/40 px-1.5 py-1.5 flex items-center justify-around shadow-[0_-4px_25px_rgba(0,0,0,0.65)]">
          {[
            { id: 'home', label: '신행홈', icon: LotusNavIcon },
            { id: 'lantern', label: '소원등', icon: Flame },
            { id: 'sanctuary', label: '대웅전', icon: SanctuaryNavIcon },
            { id: 'sutra', label: '한줄사경', icon: BookOpen },
            { id: 'bulsa', label: '불사안내', icon: Landmark },
            { id: 'profile', label: '내정보', icon: User },
          ].map((tab) => {
            const Icon = tab.icon
            const isActive =
              activeTab === tab.id ||
              (tab.id === 'profile' && (activeTab === 'agent' || activeTab === 'admin'))
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'sanctuary') {
                    if (isHealingPlaying) {
                      try {
                        healingAudioEngine.stopAll()
                        setIsHealingPlaying(false)
                      } catch {}
                    }
                    if (playSingingBowlSound) {
                      playSingingBowlSound()
                    }
                  }
                  setActiveTab(tab.id)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 transition-all outline-none focus:outline-none focus:ring-0 select-none cursor-pointer relative group ${
                  isActive ? 'text-[#F5D061]' : 'text-[#8E8475] hover:text-[#D6CEC2]'
                }`}
              >
                {/* 상단 은은한 골드 인디케이터 바 */}
                {isActive && (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-gradient-to-r from-[#F5D061] to-[#D4AF37] shadow-[0_0_8px_rgba(245,208,97,0.9)]" />
                )}
                <div
                  className={`flex items-center justify-center transition-all ${
                    isActive
                      ? 'scale-110 drop-shadow-[0_0_8px_rgba(245,208,97,0.5)]'
                      : 'group-hover:scale-105'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.2px]' : 'stroke-[1.8px]'}`} />
                </div>
                <span
                  className={`text-[11px] sm:text-[11.5px] mt-1 tracking-tight text-center truncate w-full transition-colors ${
                    isActive ? 'font-black text-[#F5D061]' : 'font-semibold text-[#A89C8A]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
