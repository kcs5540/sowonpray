// src/components/Admin/MobileAdminView.jsx
import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Phone,
  MessageSquare,
  Copy,
  Check,
  Search,
  UserPlus,
  Calendar,
  Flame,
  AlertCircle,
  X,
  RefreshCw,
  Users,
  Clock,
  CheckCircle2,
  Edit3,
  Megaphone,
  Trash2,
  Plus,
  Eye,
  Printer,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  FileText,
  Banknote,
  BellRing,
  Send,
  SlidersHorizontal,
} from 'lucide-react'
import TodayChugwonPrintModal from '../PrintModals/TodayChugwonPrintModal'
import NewMemberNotifySettingsCard from './NewMemberNotifySettingsCard'
import { notifySasiYebulCompletion } from '../../lib/smsNotifier'
import { supabase, computeZodiacAndGanji } from '../../lib/supabase'
import {
  getActiveMeritPolicy,
  fetchTempleMeritPolicy,
  fetchTempleMeritPolicyHistory,
  saveTempleMeritPolicy,
  deleteScheduledMeritPolicy,
} from '../../lib/meritSystem'
import {
  ADMIN_LEVEL_LABELS,
  getAdminLevel,
  isSuperAdmin,
  formatMemberDisplay,
  getMemberDisplayTitle,
  maskNameForPrivacy,
  maskPhoneForPrivacy,
  maskCodeForPrivacy,
} from '../../lib/memberDisplay'

export default function MobileAdminView({
  currentUser,
  isMasterOrTempleAdmin,
  members = [],
  setMembers,
  prayers = [],
  setPrayers,
  activeSasiPrayers = [],
  visits = [],
  setVisits,
  notices = [],
  setNotices,
  supabase,
  onClose,
  showToast = () => {},
}) {
  const myAdminLevel = getAdminLevel(currentUser)
  const [activeTab, setActiveTab] = useState('lanterns') // 기본 첫화면: 소원등 (오늘 축원 명부 우선)
  const navScrollRef = useRef(null)
  const navDragRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false })

  const handleNavWheel = (e) => {
    const el = navScrollRef.current
    if (!el || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
    el.scrollLeft += e.deltaY
  }

  const handleNavMouseDown = (e) => {
    const el = navScrollRef.current
    if (!el) return
    navDragRef.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    }
  }

  const handleNavMouseMove = (e) => {
    const el = navScrollRef.current
    if (!el || !navDragRef.current.isDown) return
    const x = e.pageX - el.offsetLeft
    const walk = x - navDragRef.current.startX
    if (Math.abs(walk) > 4) {
      navDragRef.current.moved = true
    }
    el.scrollLeft = navDragRef.current.scrollLeft - walk
  }

  const handleNavMouseUpOrLeave = () => {
    navDragRef.current.isDown = false
  }

  const handleNavClickCapture = (e) => {
    if (navDragRef.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      navDragRef.current.moved = false
    }
  }

  const scrollNavBy = (delta) => {
    const el = navScrollRef.current
    if (!el) return
    el.scrollBy({ left: delta, behavior: 'smooth' })
  }
  const [bulsaStatusFilter, setBulsaStatusFilter] = useState('consulting') // 기본 첫화면: 대기 ('consulting') 목록
  const [bulsaSubFilter, setBulsaSubFilter] = useState('all') // 'all' | 'mine' | 'overdue'
  const [expandedBulsaId, setExpandedBulsaId] = useState(null)
  const [consultationLogsMap, setConsultationLogsMap] = useState({})
  const [memoDrafts, setMemoDrafts] = useState({})
  const [crmDrafts, setCrmDrafts] = useState({})

  // ⚙️ 사찰 공덕 단가/한도 설정 상태 (최고관리자 / 사찰관리자 전용)
  const [policyForm, setPolicyForm] = useState(() => {
    const cur = getActiveMeritPolicy()
    return {
      lantern_points: cur.lantern_points ?? 300,
      sanctuary_points: cur.sanctuary_points ?? 300,
      sutra_points: cur.sutra_points ?? 300,
      inyeon_giver_points: cur.inyeon_giver_points ?? 1000,
      inyeon_receiver_points: cur.inyeon_receiver_points ?? 1000,
      inyeon_daily_max_count: cur.inyeon_daily_max_count ?? 10,
      usage_notice:
        cur.usage_notice ||
        '제주 소원사 종무소에서 100일 특별기도, 생전예수재, 조상영구위패 불사 참여에 정성껏 차감하여 사용하실 수 있습니다.',
      applyMode: 'now',
      scheduledAt: '',
      note: '',
    }
  })
  const [policyHistory, setPolicyHistory] = useState([])
  const [policyLoading, setPolicyLoading] = useState(false)
  const [policySaving, setPolicySaving] = useState(false)
  const [baselinePolicy, setBaselinePolicy] = useState(() => {
    const cur = getActiveMeritPolicy()
    return {
      lantern_points: cur.lantern_points ?? 300,
      sanctuary_points: cur.sanctuary_points ?? 300,
      sutra_points: cur.sutra_points ?? 300,
      inyeon_giver_points: cur.inyeon_giver_points ?? 1000,
      inyeon_receiver_points: cur.inyeon_receiver_points ?? 1000,
      inyeon_daily_max_count: cur.inyeon_daily_max_count ?? 10,
      usage_notice:
        cur.usage_notice ||
        '제주 소원사 종무소에서 100일 특별기도, 생전예수재, 조상영구위패 불사 참여에 정성껏 차감하여 사용하실 수 있습니다.',
    }
  })
  const [policyConfirmModal, setPolicyConfirmModal] = useState(null)

  const loadMeritPolicyData = async () => {
    setPolicyLoading(true)
    try {
      const [latest, hist] = await Promise.all([
        fetchTempleMeritPolicy(),
        fetchTempleMeritPolicyHistory(),
      ])
      if (latest) {
        const synced = {
          lantern_points: latest.lantern_points ?? 300,
          sanctuary_points: latest.sanctuary_points ?? 300,
          sutra_points: latest.sutra_points ?? 300,
          inyeon_giver_points: latest.inyeon_giver_points ?? 1000,
          inyeon_receiver_points: latest.inyeon_receiver_points ?? 1000,
          inyeon_daily_max_count: latest.inyeon_daily_max_count ?? 10,
          usage_notice:
            latest.usage_notice ||
            '제주 소원사 종무소에서 100일 특별기도, 생전예수재, 조상영구위패 불사 참여에 정성껏 차감하여 사용하실 수 있습니다.',
        }
        setBaselinePolicy(synced)
        setPolicyForm((prev) => ({
          ...prev,
          ...synced,
        }))
      }
      setPolicyHistory(hist || [])
    } finally {
      setPolicyLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'merit_policy' && myAdminLevel === 1) {
      loadMeritPolicyData()
    }
  }, [activeTab, myAdminLevel])

  // ① 웹앱 실시간 알림: 모바일 관제 센터가 열려 있을 때 신규회원 가입 즉시 소리·토스트·목록 반영
  useEffect(() => {
    if (!supabase) return
    const playGentleChime = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return
        const ctx = new AudioCtx()
        const playTone = (freq, startAt, dur) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(freq, startAt)
          gain.gain.setValueAtTime(0.001, startAt)
          gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.03)
          gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(startAt)
          osc.stop(startAt + dur)
        }
        const now = ctx.currentTime
        playTone(587.33, now, 0.35)
        playTone(880, now + 0.14, 0.5)
      } catch (e) {}
    }

    const channel = supabase
      .channel('admin-new-member-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'members' },
        (payload) => {
          const rec = payload?.new
          if (!rec || !rec.code) return
          const extra = rec.extra_data && typeof rec.extra_data === 'object' ? rec.extra_data : {}
          if (
            extra.imported_from_excel === true ||
            extra.registered_by === 'jongmuso_pc' ||
            extra.registered_by === 'admin_manual'
          ) {
            return
          }
          playGentleChime()
          showToast(`🪔 신규 불자 [${rec.name || '신규회원'}] 님이 모바일 법당에 가입하셨습니다!`)
          if (typeof setMembers === 'function') {
            setMembers((prev) => {
              if (!Array.isArray(prev)) return prev
              if (prev.some((m) => m.code === rec.code)) return prev
              return [rec, ...prev]
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const getPolicyChanges = () => {
    const diffs = []
    const fields = [
      { key: 'lantern_points', label: '소원등 공덕', unit: '공덕' },
      { key: 'sanctuary_points', label: '대웅전 참배 공덕', unit: '공덕' },
      { key: 'sutra_points', label: '한줄 사경 공덕', unit: '공덕' },
      { key: 'inyeon_giver_points', label: '인연 전달(추천인) 공덕', unit: '공덕' },
      { key: 'inyeon_receiver_points', label: '신규 가입(피추천인) 공덕', unit: '공덕' },
      { key: 'inyeon_daily_max_count', label: '인연 1일 최대 적립 횟수', unit: '회' },
    ]
    fields.forEach(({ key, label, unit }) => {
      const beforeVal = Number(baselinePolicy[key] ?? 0)
      const afterVal = Number(policyForm[key] ?? 0)
      if (beforeVal !== afterVal) {
        diffs.push(`${label}: ${beforeVal.toLocaleString()}${unit} → ${afterVal.toLocaleString()}${unit}`)
      }
    })
    if ((baselinePolicy.usage_notice || '').trim() !== (policyForm.usage_notice || '').trim()) {
      diffs.push('공덕금 사용 안내 문구 수정')
    }
    return diffs
  }

  const handleSaveMeritPolicy = async (e) => {
    if (e) e.preventDefault()
    if (!currentUser?.code) {
      showToast('관리자 로그인 정보가 필요합니다.')
      return
    }
    let effectiveIso = new Date().toISOString()
    if (policyForm.applyMode === 'scheduled') {
      if (!policyForm.scheduledAt) {
        showToast('예약 적용 날짜와 시간을 선택해 주세요.')
        return
      }
      const parsed = new Date(`${policyForm.scheduledAt}:00+09:00`)
      if (isNaN(parsed.getTime())) {
        showToast('올바른 예약 일시를 입력해 주세요.')
        return
      }
      effectiveIso = parsed.toISOString()
    }
    const changes = getPolicyChanges()
    setPolicyConfirmModal({
      changes,
      hasChanges: changes.length > 0,
      effectiveIso,
      applyMode: policyForm.applyMode,
      scheduledAt: policyForm.scheduledAt,
      note:
        policyForm.note.trim() ||
        (policyForm.applyMode === 'scheduled' ? '관리자 예약 변경' : '관리자 즉시 변경'),
    })
  }

  const executeSaveMeritPolicy = async () => {
    if (!policyConfirmModal || !currentUser?.code) return
    const { effectiveIso, applyMode, note } = policyConfirmModal
    setPolicySaving(true)
    try {
      const res = await saveTempleMeritPolicy({
        adminCode: currentUser.code,
        lanternPoints: policyForm.lantern_points,
        sanctuaryPoints: policyForm.sanctuary_points,
        sutraPoints: policyForm.sutra_points,
        inyeonGiverPoints: policyForm.inyeon_giver_points,
        inyeonReceiverPoints: policyForm.inyeon_receiver_points,
        inyeonDailyMaxCount: policyForm.inyeon_daily_max_count,
        usageNotice: policyForm.usage_notice,
        effectiveFrom: effectiveIso,
        note,
      })
      if (res?.ok) {
        showToast(
          applyMode === 'scheduled'
            ? '⏰ 공덕 정책 예약 변경이 등록되었습니다.'
            : '✅ 공덕 정책이 즉시 반영되었습니다!'
        )
        setPolicyConfirmModal(null)
        setPolicyForm((prev) => ({ ...prev, applyMode: 'now', scheduledAt: '', note: '' }))
        await loadMeritPolicyData()
      } else if (res?.reason === 'unauthorized') {
        showToast('최고관리자 또는 사찰관리자만 변경할 수 있습니다.')
      } else {
        showToast(`저장 실패: ${res?.reason || 'Supabase SQL(add_admin_merit_policy_rpc.sql) 실행 여부를 확인해 주세요.'}`)
      }
    } finally {
      setPolicySaving(false)
    }
  }

  const handleCancelScheduledPolicy = async (id) => {
    if (!currentUser?.code) return
    const res = await deleteScheduledMeritPolicy(id, currentUser.code)
    if (res?.ok) {
      showToast('예약된 공덕 정책이 취소되었습니다.')
      await loadMeritPolicyData()
    } else {
      showToast('이미 적용 중이거나 취소할 수 없는 항목입니다.')
    }
  }
  const [visitDateFilter, setVisitDateFilter] = useState('today') // 기본 첫화면: 오늘 예약 우선

  const myDisplayName =
    formatMemberDisplay(currentUser, { withHonorific: false }) || currentUser?.name || '관리자'
  const myCode = String(currentUser?.code || '')

  const QUICK_MEMO_TAGS = [
    '부재중 · 문자남김',
    '통화완료 · 안내함',
    '가족 상의 후 연락예정',
    '계좌번호 문자발송',
    '도량 방문예약 잡음',
    '입금 확인완료',
  ]

  // 관리자 직원 목록 (담당자 배정 드롭다운용: 1 -> 2 -> 3등급 순)
  const adminStaffList = useMemo(() => {
    return (members || [])
      .filter((m) => getAdminLevel(m) > 0)
      .sort((a, b) => getAdminLevel(a) - getAdminLevel(b))
  }, [members])

  // 코드 -> 신도/포교사 표시명 맵 (원천 추천 포교사 자동 표기용)
  const memberNameByCode = useMemo(() => {
    const map = {}
    ;(members || []).forEach((m) => {
      if (m?.code) {
        map[String(m.code)] =
          formatMemberDisplay(m, { withHonorific: false }) || m.name || String(m.code)
      }
    })
    return map
  }, [members])

  // 상담 일지 & 감사 로그 일괄 로드 (consultation_logs 테이블 미생성 시에도 안전 fallback)
  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('consultation_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(500)
        if (error || !Array.isArray(data) || cancelled) return
        const grouped = {}
        data.forEach((row) => {
          const pid = String(row.prayer_id || '')
          if (!pid) return
          if (!grouped[pid]) grouped[pid] = []
          grouped[pid].push(row)
        })
        setConsultationLogsMap(grouped)
      } catch {
        // 테이블 미생성 시 조용히 무시
      }
    })()
    return () => {
      cancelled = true
    }
  }, [supabase])
  const [lanternFilter, setLanternFilter] = useState('today') // 기본 첫화면: 오늘 축원 명부 우선
  const [isChugwonPrintOpen, setIsChugwonPrintOpen] = useState(false)
  const [copiedKakaoRoster, setCopiedKakaoRoster] = useState(false)

  // 오늘 축원 명부 스님 카톡 전달용 텍스트 복사
  const handleCopyTodayRosterForKakao = async () => {
    const now = new Date()
    const weekdays = ['일', '월', '화', '수', '목', '금', '토']
    const dateLabel = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${weekdays[now.getDay()]})`
    const lines = [
      `卍 제주 소원사 대웅전 사시예불 축원 명부`,
      `📅 ${dateLabel} 오전 10시 사시예불`,
      `🕯️ 모바일 법당 소원등 총 ${printableLanterns.length}위`,
      ``,
      ...printableLanterns.map((p, idx) => {
        const cat = p.wish_category || '소원성취'
        const wish = (p.wish_text || '가정평안 및 소원성취 발원').trim()
        const pPhone = String(p.believer_phone || '').replace(/[^0-9]/g, '')
        const matched = (members || []).find((m) => {
          if (!m) return false
          if (p.member_code && m.code === p.member_code) return true
          const mPhone = String(m.phone || '').replace(/[^0-9]/g, '')
          return pPhone.length >= 8 && mPhone && mPhone.slice(-8) === pPhone.slice(-8)
        })
        const rawBirth = String(p.birth_date || matched?.birth_date || '').trim()
        let sajuSuffix = ''
        if (rawBirth) {
          const { ganji, animal } = computeZodiacAndGanji(rawBirth)
          const cal = String(p.lunar_solar || matched?.lunar_solar || '').trim()
          const gender = String(matched?.gender || '').trim()
          const bDigits = rawBirth.replace(/[^0-9]/g, '')
          const fBirth =
            bDigits.length === 8
              ? `${bDigits.slice(0, 4)}.${bDigits.slice(4, 6)}.${bDigits.slice(6, 8)}`
              : rawBirth.replace(/-/g, '.')
          const ganjiLabel = ganji ? (ganji.endsWith('생') ? ganji : `${ganji}생`) : ''
          const animalLabel = animal ? (animal.endsWith('띠') ? animal : `${animal}띠`) : ''
          const sp = [
            `${cal ? `${cal} ` : ''}${fBirth}`,
            ganjiLabel ? `${ganjiLabel}${animalLabel ? `(${animalLabel})` : ''}` : '',
            gender,
          ].filter(Boolean)
          if (sp.length > 0) sajuSuffix = `\n   (${sp.join(' · ')})`
        }
        return `${idx + 1}. ${p.believer_name || '불자'} [${cat}]${sajuSuffix}\n   “${wish}”`
      }),
      ``,
      `🙏 대웅전 법당 주지스님께 삼가 올림`,
    ]
    const text = lines.join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedKakaoRoster(true)
    showToast(`축원 명부(${printableLanterns.length}위)가 카톡 전달용으로 복사되었습니다.`)
    setTimeout(() => setCopiedKakaoRoster(false), 2000)
  }
  const [memberSort, setMemberSort] = useState('recent') // 'recent' | 'name' | 'family' | 'merit'
  const [searchTerm, setSearchTerm] = useState('')
  const [copiedPhone, setCopiedPhone] = useState(null)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // 신규 신도 간편 등록 폼 상태
  const [newName, setNewName] = useState('')
  const [newDharmaName, setNewDharmaName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newMemo, setNewMemo] = useState('')

  // 신도 상세 정보 조회 및 간편 수정 상태
  const [editingMember, setEditingMember] = useState(null)
  const [editName, setEditName] = useState('')
  const [editDharmaName, setEditDharmaName] = useState('')
  const [editDisplayTitle, setEditDisplayTitle] = useState('')
  const [editAdminLevel, setEditAdminLevel] = useState(0)
  const [editAlimtalkOptIn, setEditAlimtalkOptIn] = useState(true)
  const [editGender, setEditGender] = useState('')
  const [editBelieverGrade, setEditBelieverGrade] = useState('일반')
  const [editPhone, setEditPhone] = useState('')
  const [editAddress, setEditAddress] = useState('')
  const [editMemo, setEditMemo] = useState('')
  const [editAdminMemo, setEditAdminMemo] = useState('')
  const [isSavingMember, setIsSavingMember] = useState(false)

  // 알림톡 수신 거부 신도 판별 맵 (전화번호 숫자만 기준)
  const alimtalkOptOutPhones = useMemo(() => {
    const set = new Set()
    ;(members || []).forEach((m) => {
      if (m?.alimtalk_opt_in === false) {
        const cPhone = String(m.phone || '').replace(/[^0-9]/g, '')
        if (cPhone.length >= 9) set.add(cPhone)
      }
    })
    return set
  }, [members])

  // 도량 공지사항 실시간 관리 상태
  const [isNoticeFormOpen, setIsNoticeFormOpen] = useState(false)
  const [noticeCategory, setNoticeCategory] = useState('법회')
  const [noticeTitle, setNoticeTitle] = useState('')
  const [noticeContent, setNoticeContent] = useState('')
  const [previewingNotice, setPreviewingNotice] = useState(null)

  // 새 공지사항 등록
  const handleCreateNotice = (e) => {
    e.preventDefault()
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      showToast('공지 제목과 상세 내용을 입력해 주세요.')
      return
    }

    const badgeMap = {
      '법회': '특별법회',
      '불사': '대작불사',
      '안내': '도량참배',
      '일반': '도량소식',
    }

    const newNotice = {
      id: 'notice-' + Date.now(),
      category: noticeCategory,
      badge: badgeMap[noticeCategory] || '도량소식',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      title: noticeTitle.trim(),
      summary: noticeContent.trim().slice(0, 70) + (noticeContent.trim().length > 70 ? '...' : ''),
      content: noticeContent.trim(),
      isPinned: false,
    }

    if (typeof setNotices === 'function') {
      setNotices((prev) => [newNotice, ...prev])
    }
    setNoticeTitle('')
    setNoticeContent('')
    setIsNoticeFormOpen(false)
    showToast('📢 새 공지사항이 등록되어 신행홈에 실시간 전파되었습니다.')
  }

  // 공지사항 삭제
  const handleDeleteNotice = (noticeId, title) => {
    if (window.confirm(`'${title}'\n\n이 공지사항을 삭제하시겠습니까?\n삭제 즉시 모든 신도님의 홈 화면 롤링 배너에서도 제외됩니다.`)) {
      if (typeof setNotices === 'function') {
        setNotices((prev) => prev.filter((item) => item.id !== noticeId))
      }
      showToast('공지사항이 삭제되었습니다.')
    }
  }

  // 💛 사시예불 회향 알림톡 발송 이력 (중복 발송 원천 차단 · localStorage 영구 저장)
  const ALIMTALK_SENT_STORAGE_KEY = 'sowonsa_sasi_alimtalk_sent_v1'
  const [sentAlimtalkMap, setSentAlimtalkMap] = useState(() => {
    try {
      const raw = localStorage.getItem(ALIMTALK_SENT_STORAGE_KEY)
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })
  const [isBulkSendingAlimtalk, setIsBulkSendingAlimtalk] = useState(false)

  // 💛 알림톡 발송 여부 확인 (Supabase DB `prayed_at` 서버 동기화 + localStorage 통합)
  const getAlimtalkSentInfo = (p) => {
    const pid = String(p?.id || p?.db_id || '')
    const prayedAtStr = String(p?.prayed_at || '')
    if (prayedAtStr.includes('알림톡 발송완료')) {
      const m = prayedAtStr.match(/\(([^)]+)\)/)
      return { sentAt: m ? m[1] : '완료' }
    }
    if (pid && sentAlimtalkMap[pid]) {
      return sentAlimtalkMap[pid]
    }
    return null
  }

  const markAlimtalkSent = (prayerId) => {
    if (!prayerId) return
    const pid = String(prayerId)
    const timeStr = new Date().toLocaleTimeString('ko-KR', {
      timeZone: 'Asia/Seoul',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const dbStamp = `알림톡 발송완료 (${timeStr})`

    setSentAlimtalkMap((prev) => {
      const next = { ...prev, [pid]: { sentAt: timeStr } }
      try {
        localStorage.setItem(ALIMTALK_SENT_STORAGE_KEY, JSON.stringify(next))
      } catch {}
      return next
    })

    // React 상태 및 Supabase 서버 DB 즉시 동기화 (PC·모바일·스님 폰 100% 일치!)
    if (typeof setPrayers === 'function') {
      setPrayers((prev) =>
        (prev || []).map((item) =>
          String(item.id || item.db_id || '') === pid ? { ...item, prayed_at: dbStamp } : item
        )
      )
    }
    if (supabase) {
      supabase
        .from('prayers')
        .update({ prayed_at: dbStamp })
        .eq('id', pid)
        .then(() => {})
        .catch(() => {})
    }
  }

  // 한국시간(KST) 기준 오늘 특정 시각(09:00 / 11:00 등) 타임스탬프 계산
  const getTodayKstHourMs = (hour = 9) => {
    const kstDateStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
    const hh = String(hour).padStart(2, '0')
    return new Date(`${kstDateStr}T${hh}:00:00+09:00`).getTime()
  }

  const getToday9AmMs = () => getTodayKstHourMs(9)
  const getToday11AmMs = () => getTodayKstHourMs(11)
  const isAfterToday11AM = Date.now() >= getToday11AmMs()

  // 오늘 오전 09:00 마감 이후 이미 새 소원등을 켠(내일 예불 배정 완료) 불자 전화번호 목록
  const reLitPhonesAfterToday11AM = useMemo(() => {
    const today9AM = getToday9AmMs()
    const set = new Set()
    ;(prayers || []).forEach((p) => {
      const cat = String(p?.wish_category || '')
      const type = String(p?.prayer_type || '')
      if (cat.includes('인등') || type === 'indeung_1yr' || cat.includes('100일') || type === 'prayer_100d') return
      if (!p?.created_at) return
      const pTime = new Date(p.created_at).getTime()
      if (!isNaN(pTime) && pTime >= today9AM) {
        const cPhone = String(p.believer_phone || '').replace(/[^0-9]/g, '')
        if (cPhone.length >= 9) set.add(cPhone)
      }
    })
    return set
  }, [prayers])

  // 한국시간(KST) 기준 "오늘 오전 11시 회향·소등(어제 09:00 ~ 오늘 08:59 접수분)" 판별 헬퍼
  // - 신도 화면(App.jsx computeSasiSchedule)의 오전 09:00 마감 기준과 100% 동일!
  // - 오늘 09:00 이후 접수분은 내일 오전 10시 사시예불 대상이므로 오늘 11시에 소등되지 않음 (누락 0%)
  const checkToday11AmExtinguished = (p) => {
    const cat = String(p?.wish_category || '')
    const type = String(p?.prayer_type || '')
    if (cat.includes('인등') || type === 'indeung_1yr' || cat.includes('100일') || type === 'prayer_100d') {
      return false
    }
    if (!p?.created_at) return false
    const pTime = new Date(p.created_at).getTime()
    if (isNaN(pTime)) return false

    const today9AM = getToday9AmMs()
    const yesterday9AM = today9AM - 24 * 60 * 60 * 1000
    const today11AM = getToday11AmMs()
    const nowMs = Date.now()

    return nowMs >= today11AM && pTime >= yesterday9AM && pTime < today9AM
  }

  // ============================================================================
  // [김철수 대표님 불사 운영 표준 철학 정립]
  // 1. 1일 소원등만 무료 불사 (상담/입금 불필요, 24시간 후 자동 회향 -> 3번 탭 직행)
  // 2. 그 외의 모든 유료 불사 (49재, 천도재, 위패, 기일제사, 1년 인등, 100일 기도, 공양미 등)는
  //    종무소의 상담, 입금 확인, 완료(봉안/점등/회향) 관리가 반드시 필요하므로 1번 탭에 총집결!
  // ============================================================================
  const bulsaInquiries = useMemo(() => {
    const rawList = (prayers || []).filter((p) => {
      const cat = String(p.wish_category || '')
      const type = String(p.prayer_type || '')

      // 유료 불사 판별 (상담, 입금, 완료 관리가 필요한 모든 불사 종목)
      const isPaidBulsa =
        type === 'indeung_1yr' ||
        type === 'prayer_100d' ||
        type === 'wipae' ||
        cat.includes('49재') ||
        cat.includes('천도재') ||
        cat.includes('위패') ||
        cat.includes('기일') ||
        cat.includes('인등') ||
        cat.includes('100일') ||
        cat.includes('생전예수재') ||
        cat.includes('삼성각') ||
        cat.includes('공양미') ||
        cat.includes('불사') ||
        p.status === 'consulting' ||
        p.status === 'in_progress'

      return isPaidBulsa
    })

    // 동일 불자 + 동일 발원 + 동일 일자 중복 접수건 디둡 (중복 카드 연속 노출 착시 방지)
    const seen = new Set()
    const deduped = []
    rawList.forEach((p) => {
      const dateKey = p.created_at ? p.created_at.slice(0, 10) : 'unknown'
      const key = `${p.believer_name}_${(p.believer_phone || '').replace(/[^0-9]/g, '')}_${dateKey}_${p.wish_category}_${(p.wish_text || '').trim()}`
      if (!seen.has(key)) {
        seen.add(key)
        deduped.push(p)
      }
    })
    return deduped
  }, [prayers])

  // 유료 불사 5단계 진행 상태 헬퍼 함수
  // - consulting: 접수대기 (빨간색 [대기])
  // - in_progress: 상담진행 (주황색 [상담중])
  // - payment_pending: 입금대기 (파란색 [입금대기])
  // - completed, paid, prayed: 입금·접수완료 (초록색 [완료])
  // - cancelled: 보류/취소 (회색 [보류/취소])
  const getBulsaStatus = (p) => {
    const status = typeof p === 'object' && p ? p.status : (typeof p === 'string' ? p : '')
    if (status === 'in_progress') return 'in_progress'
    if (status === 'payment_pending') return 'payment_pending'
    if (status === 'cancelled') return 'cancelled'
    if (status === 'completed' || status === 'paid' || status === 'prayed') return 'completed'
    return 'consulting' // 기본값: 접수대기
  }

  const isBulsaOverdue24h = (p) => {
    if (getBulsaStatus(p) !== 'consulting' || !p?.created_at) return false
    const ts = new Date(p.created_at).getTime()
    return !isNaN(ts) && Date.now() - ts >= 24 * 60 * 60 * 1000
  }

  // 상태별 건수 계산
  const pendingBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => getBulsaStatus(p) === 'consulting').length
  }, [bulsaInquiries])

  const inProgressBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => getBulsaStatus(p) === 'in_progress').length
  }, [bulsaInquiries])

  const paymentPendingBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => getBulsaStatus(p) === 'payment_pending').length
  }, [bulsaInquiries])

  const completedBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => getBulsaStatus(p) === 'completed').length
  }, [bulsaInquiries])

  const cancelledBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => getBulsaStatus(p) === 'cancelled').length
  }, [bulsaInquiries])

  const myAssignedBulsaCount = useMemo(() => {
    if (!myCode) return 0
    return bulsaInquiries.filter((p) => String(p.assigned_to_code || '') === myCode).length
  }, [bulsaInquiries, myCode])

  const overdueBulsaCount = useMemo(() => {
    return bulsaInquiries.filter((p) => isBulsaOverdue24h(p)).length
  }, [bulsaInquiries])

  // 상담 필터 적용 목록
  const filteredBulsaList = useMemo(() => {
    return bulsaInquiries.filter((p) => {
      const s = getBulsaStatus(p)
      if (bulsaSubFilter === 'mine' && String(p.assigned_to_code || '') !== myCode) return false
      if (bulsaSubFilter === 'overdue' && !isBulsaOverdue24h(p)) return false
      if (bulsaStatusFilter === 'consulting') return s === 'consulting'
      if (bulsaStatusFilter === 'in_progress') return s === 'in_progress'
      if (bulsaStatusFilter === 'payment_pending') return s === 'payment_pending'
      if (bulsaStatusFilter === 'completed') return s === 'completed'
      if (bulsaStatusFilter === 'cancelled') return s === 'cancelled'
      return true
    })
  }, [bulsaInquiries, bulsaStatusFilter, bulsaSubFilter, myCode])

  // 도량 방문 예약 날짜 키 계산 (오늘, 내일, 모레, 글피)
  const visitDateKeys = useMemo(() => {
    const formatDate = (d) => {
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const date = String(d.getDate()).padStart(2, '0')
      return `${year}-${month}-${date}`
    }
    const now = new Date()
    const d0 = new Date(now)
    const d1 = new Date(now); d1.setDate(d1.getDate() + 1)
    const d2 = new Date(now); d2.setDate(d2.getDate() + 2)
    const d3 = new Date(now); d3.setDate(d3.getDate() + 3)

    return {
      today: formatDate(d0),
      tomorrow: formatDate(d1),
      afterTomorrow: formatDate(d2),
      geulpi: formatDate(d3),
    }
  }, [])

  // 일자별 방문 예약 그룹화
  const visitGroups = useMemo(() => {
    const todayList = []
    const tomorrowList = []
    const afterTomorrowList = []
    const geulpiList = []
    const pastList = []

    ;(visits || []).forEach((v) => {
      const vDate = String(v.visit_date || '').trim()
      if (vDate === visitDateKeys.today) {
        todayList.push(v)
      } else if (vDate === visitDateKeys.tomorrow) {
        tomorrowList.push(v)
      } else if (vDate === visitDateKeys.afterTomorrow) {
        afterTomorrowList.push(v)
      } else if (vDate >= visitDateKeys.geulpi) {
        geulpiList.push(v)
      } else if (vDate < visitDateKeys.today) {
        pastList.push(v)
      } else {
        todayList.push(v)
      }
    })

    return {
      today: todayList,
      tomorrow: tomorrowList,
      afterTomorrow: afterTomorrowList,
      geulpi: geulpiList,
      past: pastList,
    }
  }, [visits, visitDateKeys])

  // 방문 예정 D-Day 뱃지 계산 함수
  const getVisitDDayBadge = (visitDate) => {
    if (!visitDate) return null
    if (visitDate === visitDateKeys.today) {
      return (
        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-600 text-white flex items-center gap-1 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
          오늘 방문
        </span>
      )
    }
    if (visitDate === visitDateKeys.tomorrow) {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
          내일 (D-1)
        </span>
      )
    }
    if (visitDate === visitDateKeys.afterTomorrow) {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF5EB] text-[#7A6B58] border border-[#DDD3BF]">
          모레 (D-2)
        </span>
      )
    }
    if (visitDate === visitDateKeys.geulpi) {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF5EB] text-[#7A6B58] border border-[#DDD3BF]">
          글피 (D-3)
        </span>
      )
    }
    if (visitDate < visitDateKeys.today) {
      return (
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#8C8375]">
          지난 일정
        </span>
      )
    }
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF5EB] text-[#7A6B58] border border-[#DDD3BF]">
        예정
      </span>
    )
  }

  // 현재 선택된 일자의 방문 예약 목록
  const currentVisits = useMemo(() => {
    if (visitDateFilter === 'today') return visitGroups.today
    if (visitDateFilter === 'tomorrow') return visitGroups.tomorrow
    if (visitDateFilter === 'afterTomorrow') return visitGroups.afterTomorrow
    if (visitDateFilter === 'geulpi') return visitGroups.geulpi
    return visits
  }, [visitDateFilter, visitGroups, visits])

  // 2. 일반 소원등 & 인등 목록 (부처님 전 일상 기도 & 사시예불 축원 대상)
  const regularLanterns = useMemo(() => {
    const rawList = (prayers || []).filter((p) => {
      const cat = String(p.wish_category || '')
      const isBulsa =
        cat.includes('49재') ||
        cat.includes('천도재') ||
        cat.includes('위패') ||
        cat.includes('기일') ||
        cat.includes('삼성각') ||
        cat.includes('생전예수재')
      // 불사 상담 접수건(대기, 상담중)이 아닌 순수 등/기도 건
      return (!isBulsa || p.status === 'prayed') && p.status !== 'consulting' && p.status !== 'in_progress'
    })

    // 동일 일자 + 동일 불자 + 동일 발원 중복 노출 차단 (1일 1회 정진 원칙)
    const seen = new Set()
    const dedupedList = []
    rawList.forEach((p) => {
      const dateKey = p.created_at ? p.created_at.slice(0, 10) : 'unknown'
      const key = `${p.believer_name}_${(p.believer_phone || '').replace(/[^0-9]/g, '')}_${dateKey}_${(p.wish_text || '').trim()}`
      if (!seen.has(key)) {
        seen.add(key)
        dedupedList.push(p)
      }
    })
    return dedupedList
  }, [prayers])

  // 소원등 접수 일자 친화적 포맷팅 함수 (오늘 / 어제 / 그저께 / 날짜)
  const formatLanternDate = (dateStr) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return ''
      const month = d.getMonth() + 1
      const day = d.getDate()
      const now = new Date()
      const isToday = d.toDateString() === now.toDateString()
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      const isYesterday = d.toDateString() === yesterday.toDateString()

      if (isToday) return `${month}.${day} (오늘)`
      if (isYesterday) return `${month}.${day} (어제)`
      return `${month}.${day}`
    } catch (e) {
      return ''
    }
  }

  // 사시예불 09:00 마감 기준 정밀 분류 (신도 화면 App.jsx와 100% 동일 주기)
  // - todaySasiRoster: 어제 09:00 ~ 오늘 08:59 접수 (오늘 10시 사시예불 대상 -> 11시 회향·소등)
  // - nextSasiRoster: 오늘 09:00 ~ 현재 접수 (내일 10시 사시예불 대상 -> 현재 점등 중)
  const { todaySasiRoster, nextSasiRoster } = useMemo(() => {
    const today9AM = getToday9AmMs()
    const yesterday9AM = today9AM - 24 * 60 * 60 * 1000
    const dedup = (arr) => {
      const seen = new Set()
      return arr.filter((p) => {
        const key = `${p.believer_name}_${(p.believer_phone || '').replace(/[^0-9]/g, '')}_${p.wish_category}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
    }

    const todayBatch = []
    const nextBatch = []
    regularLanterns.forEach((p) => {
      if (!p?.created_at) return
      const pTime = new Date(p.created_at).getTime()
      if (isNaN(pTime)) return
      if (pTime >= today9AM) {
        nextBatch.push(p)
      } else if (pTime >= yesterday9AM && pTime < today9AM) {
        todayBatch.push(p)
      }
    })

    return {
      todaySasiRoster: dedup(todayBatch),
      nextSasiRoster: dedup(nextBatch),
    }
  }, [regularLanterns])

  // 현재 시간 기준 주 축원 명부 (오전 11시 전: 오늘 10시 예불 명부 / 오전 11시 후: 내일 10시 예불 점등 중)
  const todayLanterns = isAfterToday11AM ? nextSasiRoster : todaySasiRoster

  // 현재 필터링된 소원등 목록 ('today' | 'extinguished' | 'all')
  const currentLanterns = useMemo(() => {
    if (lanternFilter === 'today') return todayLanterns
    if (lanternFilter === 'extinguished') return todaySasiRoster
    return regularLanterns
  }, [lanternFilter, todayLanterns, todaySasiRoster, regularLanterns])

  // 출력·카톡 복사 대상 명부 (선택된 탭 기준: 'extinguished' 선택 시 오늘 회향 명부 재출력 가능)
  const printableLanterns = lanternFilter === 'extinguished' ? todaySasiRoster : todayLanterns

  // 3. 신도 검색 및 다각도 정렬 목록 (최근등록순 / 이름순 / 가족많은순 / 정진공덕순)
  const sortedAndSearchedMembers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const cleanQ = q.replace(/[^0-9]/g, '')

    // 1) 검색 필터링
    let list = (members || []).filter((m) => {
      if (!q) return true
      const name = String(m.name || '').toLowerCase()
      const dharma = String(m.dharma_name || '').toLowerCase()
      const phone = String(m.phone || '').replace(/[^0-9]/g, '')
      const memo = String(m.family_memo || '').toLowerCase()
      return (
        name.includes(q) ||
        dharma.includes(q) ||
        memo.includes(q) ||
        (cleanQ && phone.includes(cleanQ))
      )
    })

    // 2) 정렬 기준 적용
    return [...list].sort((a, b) => {
      if (memberSort === 'name') {
        return String(a.name || '').localeCompare(String(b.name || ''), 'ko')
      }
      if (memberSort === 'family') {
        const famA = Number(a.believers_count) || (a.family_memo ? 2 : 1)
        const famB = Number(b.believers_count) || (b.family_memo ? 2 : 1)
        return famB - famA
      }
      if (memberSort === 'merit') {
        const meritA = Number(a.merit_count) || 0
        const meritB = Number(b.merit_count) || 0
        return meritB - meritA
      }
      // 'recent' (최근 등록일시 최신순)
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0
      return timeB - timeA
    })
  }, [members, searchTerm, memberSort])

  // 방문 목적 텍스트를 한눈에 들어오게 간결하게 정돈
  // 신도 최근 활동 및 메모 정돈 헬퍼 함수
  const renderMemberActivityOrMemo = (memo) => {
    if (!memo) return null
    const text = String(memo).trim()

    // 1) 소원등 신청 자동 등록 메모 처리
    if (text.includes('대웅전 소원등(') || text.includes('소원등(')) {
      const match = text.match(/소원등\(([^)]+)\)/)
      const category = match ? match[1] : '가족건강'
      return (
        <div className="flex items-center gap-1 mt-1 text-[11px] text-[#8A6510]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          <span className="font-bold">최근 등:</span>
          <span>{category}</span>
        </div>
      )
    }

    // 2) 불사·상담 신청 자동 등록 메모 처리
    if (text.includes('상담 신청으로') || text.includes('불사안내(')) {
      const match = text.match(/불사안내\(([^)]+)\)/)
      const category = match ? match[1] : '49재/천도재'
      return (
        <div className="flex items-center gap-1 mt-1 text-[11px] text-red-700">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
          <span className="font-bold">상담:</span>
          <span>{category}</span>
        </div>
      )
    }

    // 3) 관리자 간편등록 등 기타 자동 문구 정돈
    if (text.includes('전산 자동 등록') || text.includes('모바일 관제센터')) {
      return (
        <div className="flex items-center gap-1 mt-1 text-[10.5px] text-[#8C8273]">
          <span className="font-medium">신적부 등록 신도</span>
        </div>
      )
    }

    // 4) 실제 입력된 수기 메모
    return (
      <p className="text-[11px] text-[#5A4F43] line-clamp-1 mt-1 font-serif-kr">
        “{text}”
      </p>
    )
  }

  const formatVisitPurpose = (purpose) => {
    const p = String(purpose || '')
    if (p.includes('공양') || p.includes('식사') || p.includes('차')) return '차담 & 점심공양'
    if (p.includes('상담') || p.includes('스님')) return '스님 차담상담'
    if (p.includes('참배')) return '도량 참배'
    return p || '도량 방문'
  }

  // 전화번호 클립보드 복사
  const handleCopyPhone = (phone) => {
    if (!phone) return
    const clean = phone.replace(/[^0-9]/g, '')
    const formatted = clean.length === 11 ? `${clean.slice(0, 3)}-${clean.slice(3, 7)}-${clean.slice(7)}` : phone
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(formatted)
      setCopiedPhone(phone)
      showToast('연락처가 복사되었습니다.')
      setTimeout(() => setCopiedPhone(null), 2000)
    }
  }

  // 상담 일지 & 자동 감사 로그 기록 (Append-Only: 수정·삭제 불가)
  const appendConsultationLog = async (prayerId, actionType, memoText) => {
    const pid = String(prayerId || '')
    const text = String(memoText || '').trim()
    if (!pid || !text) return

    const optimisticEntry = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      temple_id: 'sowonsa',
      prayer_id: pid,
      author_code: myCode || null,
      author_name: myDisplayName,
      action_type: actionType || 'memo',
      memo: text,
      created_at: new Date().toISOString(),
    }

    setConsultationLogsMap((prev) => ({
      ...prev,
      [pid]: [optimisticEntry, ...(prev[pid] || [])],
    }))

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('consultation_logs')
          .insert({
            temple_id: 'sowonsa',
            prayer_id: pid,
            author_code: myCode || null,
            author_name: myDisplayName,
            action_type: actionType || 'memo',
            memo: text,
          })
          .select()
          .single()
        if (!error && data) {
          setConsultationLogsMap((prev) => ({
            ...prev,
            [pid]: (prev[pid] || []).map((item) => (item.id === optimisticEntry.id ? data : item)),
          }))
        }
      } catch {
        // SQL 마이그레이션 전에도 에러 없이 로컬 반영 유지
      }
    }
  }

  // 상담 상태 변경 (5단계 + 3등급 최종완료 제한 + 자동 담당자 선점 + 감사 로그 기록)
  const handleUpdatePrayerStatus = async (prayerId, newStatus) => {
    const statusLabels = {
      consulting: '접수대기',
      in_progress: '상담진행',
      payment_pending: '입금대기',
      completed: '입금·접수완료',
      cancelled: '보류/취소',
    }

    if (newStatus === 'completed' && myAdminLevel === 3) {
      showToast('⚠️ 최종 [입금·접수완료] 확정은 1·2등급 관리자만 가능합니다. [입금대기]로 올려주세요.')
      return
    }

    const targetId = prayerId
    const target = prayers.find(
      (p) =>
        String(p.id) === String(targetId) ||
        (p.db_id && String(p.db_id) === String(targetId))
    )
    const dbId = String(target?.db_id || target?.id || targetId)
    const prevStatus = target ? getBulsaStatus(target) : 'consulting'
    if (prevStatus === newStatus) return

    // 상담진행 / 입금대기로 변경 시 미배정 상태면 현재 로그인 관리자 자동 담당 배정
    const shouldAutoAssign =
      (newStatus === 'in_progress' || newStatus === 'payment_pending') &&
      !target?.assigned_to_code &&
      myCode

    const patchFields = {
      status: newStatus,
      ...(shouldAutoAssign
        ? { assigned_to_code: myCode, assigned_to_name: myDisplayName }
        : {}),
    }

    setPrayers((prev) =>
      prev.map((p) => {
        const matches =
          String(p.id) === String(targetId) ||
          (p.db_id && String(p.db_id) === String(targetId))
        return matches ? { ...p, ...patchFields } : p
      })
    )

    if (supabase && dbId) {
      try {
        const { error } = await supabase
          .from('prayers')
          .update(patchFields)
          .eq('id', dbId)
        if (error) {
          // CRM 컬럼 SQL 실행 전에도 기존 status 업데이트는 100% 유지
          await supabase.from('prayers').update({ status: newStatus }).eq('id', dbId)
        }
      } catch (err) {
        console.error('Prayer status update exception:', err)
      }
    }

    const assignSuffix = shouldAutoAssign ? ` (담당자 자동 배정: ${myDisplayName})` : ''
    appendConsultationLog(
      dbId,
      'status_change',
      `[${statusLabels[prevStatus] || prevStatus} → ${statusLabels[newStatus] || newStatus}] 상태 변경${assignSuffix}`
    )

    const destTab =
      newStatus === 'consulting'
        ? '대기'
        : newStatus === 'in_progress'
        ? '상담중'
        : newStatus === 'payment_pending'
        ? '입금대기'
        : newStatus === 'completed'
        ? '완료'
        : '보류/취소'
    showToast(`진행 상태가 [${statusLabels[newStatus] || newStatus}]로 변경되었습니다. (→ [${destTab}] 탭)`)
  }

  // 담당자 배정 및 이관 (누구에서 누구로 변경됐는지 이전 -> 이후 자동 기록)
  const handleAssignPrayer = async (prayerId, staffCode, staffName) => {
    const target = prayers.find(
      (p) =>
        String(p.id) === String(prayerId) ||
        (p.db_id && String(p.db_id) === String(prayerId))
    )
    const dbId = String(target?.db_id || target?.id || prayerId)
    const prevCode = String(target?.assigned_to_code || '')
    const prevName = target?.assigned_to_name || '미배정'
    const nextCode = staffCode || null
    const nextName = staffName || null
    if (prevCode === String(nextCode || '')) return

    setPrayers((prev) =>
      prev.map((p) => {
        const matches =
          String(p.id) === String(prayerId) ||
          (p.db_id && String(p.db_id) === String(prayerId))
        return matches
          ? { ...p, assigned_to_code: nextCode, assigned_to_name: nextName }
          : p
      })
    )

    if (supabase && dbId) {
      try {
        await supabase
          .from('prayers')
          .update({ assigned_to_code: nextCode, assigned_to_name: nextName })
          .eq('id', dbId)
      } catch (err) {
        console.error('Assign prayer error:', err)
      }
    }

    appendConsultationLog(
      dbId,
      'assign',
      nextName
        ? `담당자 변경: [${prevName} → ${nextName}]`
        : `담당자 해제: [${prevName} → 미배정]`
    )
    showToast(nextName ? `👤 담당자가 [${nextName}]님으로 지정되었습니다.` : '담당자 지정이 해제되었습니다.')
  }

  // 안내 금액 · 입금 예정자명 · 재연락 예정일 저장
  const handleSaveBulsaCrmMeta = async (prayerId) => {
    const target = prayers.find(
      (p) =>
        String(p.id) === String(prayerId) ||
        (p.db_id && String(p.db_id) === String(prayerId))
    )
    const dbId = String(target?.db_id || target?.id || prayerId)
    const draft = crmDrafts[dbId] || {}

    const rawAmount = String(draft.promised_amount ?? target?.promised_amount ?? '').replace(/[^0-9]/g, '')
    const promisedAmount = rawAmount ? Number(rawAmount) : null
    const depositorName = String(draft.depositor_name ?? target?.depositor_name ?? '').trim() || null
    const followUpDate = String(draft.follow_up_date ?? target?.follow_up_date ?? '').trim() || null

    const patch = {
      promised_amount: promisedAmount,
      depositor_name: depositorName,
      follow_up_date: followUpDate,
    }

    setPrayers((prev) =>
      prev.map((p) => {
        const matches =
          String(p.id) === String(prayerId) ||
          (p.db_id && String(p.db_id) === String(prayerId))
        return matches ? { ...p, ...patch } : p
      })
    )

    if (supabase && dbId) {
      try {
        await supabase.from('prayers').update(patch).eq('id', dbId)
      } catch (err) {
        console.error('CRM meta update error:', err)
      }
    }

    const parts = []
    if (promisedAmount) parts.push(`안내금액 ${promisedAmount.toLocaleString()}원`)
    if (depositorName) parts.push(`입금자명 "${depositorName}"`)
    if (followUpDate) parts.push(`재연락일 ${followUpDate}`)
    if (parts.length > 0) {
      appendConsultationLog(dbId, 'payment', `입금·일정 정보 저장 (${parts.join(' · ')})`)
    }
    showToast('💾 안내금액·입금자명·재연락 일정이 저장되었습니다.')
  }

  // 상담 메모 기록 (직접 입력 또는 원터치 빠른 태그)
  const handleAddConsultationMemo = async (prayerId, customText = null) => {
    const target = prayers.find(
      (p) =>
        String(p.id) === String(prayerId) ||
        (p.db_id && String(p.db_id) === String(prayerId))
    )
    const dbId = String(target?.db_id || target?.id || prayerId)
    const text = String(customText !== null ? customText : memoDrafts[dbId] || '').trim()
    if (!text) return

    await appendConsultationLog(dbId, 'memo', text)
    if (customText === null) {
      setMemoDrafts((prev) => ({ ...prev, [dbId]: '' }))
    }
    showToast('📝 상담 일지가 기록되었습니다.')
  }

  // 방문 예약 상태 변경 (DB 실시간 반영 및 토스트 안내)
  const handleUpdateVisitStatus = async (visitId, newStatus) => {
    const statusLabels = {
      reserved: '접수대기',
      confirmed: '예약확정',
      completed: '방문완료',
      cancelled: '예약취소',
    }

    setVisits((prev) =>
      prev.map((v) => (v.id === visitId ? { ...v, status: newStatus } : v))
    )

    if (supabase) {
      try {
        const { error } = await supabase
          .from('visits')
          .update({ status: newStatus })
          .eq('id', visitId)
        if (error) console.error('Visits DB update error:', error)
      } catch (e) {
        console.error('Visits DB exception:', e)
      }
    }
    showToast(`방문 예약이 [${statusLabels[newStatus] || newStatus}] 상태로 DB에 저장되었습니다.`)
  }

  // 3등급 개인정보 마스킹 모드 (현재 소수 내부 직원 운영 단계라 비활성화 — 향후 외부 봉사자 확대 시 true 전환 가능)
  const isLevel3PrivacyMode = false

  // 신도 상세 정보 모달 열기 (1·2등급 전용)
  const handleOpenEditModal = (m) => {
    if (isLevel3PrivacyMode) {
      showToast('신도 상세 정보 수정은 1·2등급 관리자 전용 기능입니다.')
      return
    }
    setEditingMember(m)
    setEditName(m.name || '')
    setEditDharmaName(m.dharma_name || '')
    setEditDisplayTitle(getMemberDisplayTitle(m))
    setEditAdminLevel(getAdminLevel(m))
    setEditAlimtalkOptIn(m.alimtalk_opt_in !== false)
    setEditGender(m.gender || '')
    setEditBelieverGrade(m.believer_grade || '일반')
    setEditPhone(m.phone || '')
    setEditAddress(m.address || '')
    setEditMemo(m.family_memo || '')
    setEditAdminMemo(m.admin_memo || '')
  }

  // 신도 정보 수정 저장 (로컬 상태 + Supabase 실시간 동기화)
  const handleSaveMemberEdit = async (e) => {
    e.preventDefault()
    if (!editingMember) return
    if (!editName.trim() || !editPhone.trim()) {
      showToast('성함과 연락처를 입력해 주세요.')
      return
    }

    setIsSavingMember(true)
    const cleanPhone = editPhone.replace(/[^0-9]/g, '')
    const formattedPhone = cleanPhone.length === 11
      ? `${cleanPhone.slice(0, 3)}-${cleanPhone.slice(3, 7)}-${cleanPhone.slice(7)}`
      : editPhone.trim()

    const updatedData = {
      name: editName.trim(),
      dharma_name: editDharmaName.trim(),
      display_title: editDisplayTitle.trim() || null,
      alimtalk_opt_in: Boolean(editAlimtalkOptIn),
      gender: editGender || null,
      believer_grade: editBelieverGrade || '일반',
      phone: formattedPhone,
      address: editAddress.trim(),
      family_memo: editMemo.trim(),
      admin_memo: editAdminMemo.trim() || null,
      updated_at: new Date().toISOString(),
    }

    // 오직 1등급 최고 관리자만 타인의 관리자 등급(admin_level) 변경 가능
    if (isSuperAdmin(currentUser)) {
      updatedData.admin_level = Number(editAdminLevel) || 0
    }

    // 로컬 상태 즉시 동기화
    setMembers((prev) =>
      prev.map((m) =>
        (m.id === editingMember.id || m.code === editingMember.code)
          ? { ...m, ...updatedData }
          : m
      )
    )

    // Supabase 클라우드 실시간 반영
    if (supabase) {
      try {
        let query = supabase.from('members').update(updatedData)
        if (editingMember.id) {
          query = query.eq('id', editingMember.id)
        } else if (editingMember.code) {
          query = query.eq('code', editingMember.code)
        }
        const { error } = await query
        if (error) console.error('Member update error in Supabase:', error)
      } catch (err) {
        console.error('Member update exception:', err)
      }
    }

    setIsSavingMember(false)
    setEditingMember(null)
    showToast(`[${updatedData.name}] 신도 정보가 성공적으로 저장되었습니다.`)
  }

  // 현장 신규 신도 등록
  const handleRegisterNewBeliever = async (e) => {
    e.preventDefault()
    if (!newName.trim() || !newPhone.trim()) {
      showToast('이름과 연락처를 입력해 주세요.')
      return
    }

    const cleanPhone = newPhone.replace(/[^0-9]/g, '')
    if (cleanPhone.length < 10) {
      showToast('연락처 11자리를 올바르게 입력해 주세요.')
      return
    }

    const code = cleanPhone.slice(-8)
    const formattedPhone = `${cleanPhone.slice(0, 3)}-${cleanPhone.slice(3, 7)}-${cleanPhone.slice(7)}`

    const newBeliever = {
      code,
      phone: formattedPhone,
      password_pin: code.slice(-4) || '1234',
      name: newName.trim(),
      dharma_name: newDharmaName.trim(),
      birth_date: '',
      lunar_solar: '음력',
      address: '',
      family_memo: newMemo.trim() || '모바일 관리자창 현장 간편 등록',
      role: 'believer',
      parent_code: currentUser?.code || '33065540',
      bank_name: '',
      bank_account: '',
      account_holder: '',
      merit_count: 0,
      believers_count: 0,
      wipae_count: 0,
      extra_data: { registered_via: 'mobile_admin_quick' },
      is_active: true,
      created_at: new Date().toISOString(),
    }

    setMembers((prev) => [newBeliever, ...prev])

    if (supabase) {
      try {
        await supabase.from('members').upsert([newBeliever], { onConflict: 'code' })
      } catch (e) {}
    }

    showToast(`불자 ${newName}님이 정상 등록되었습니다.`)
    setNewName('')
    setNewDharmaName('')
    setNewPhone('')
    setNewMemo('')
    setIsRegisterOpen(false)
  }

  // 데이터 수동 새로고침
  const handleRefresh = async () => {
    if (!supabase) return
    setIsRefreshing(true)
    try {
      const [prayersRes, visitsRes, membersRes] = await Promise.all([
        supabase.from('prayers').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('visits').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('members').select('*').order('created_at', { ascending: false }).limit(300),
      ])

      if (prayersRes.data) setPrayers(prayersRes.data)
      if (visitsRes.data) setVisits(visitsRes.data)
      if (membersRes.data) setMembers(membersRes.data)
      showToast('최신 데이터를 성공적으로 동기화했습니다.')
    } catch (e) {
      showToast('새로고침 중 오류가 발생했습니다.')
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#F4F1EA] text-[#2D241C] flex flex-col overflow-hidden font-sans">
      {/* 1. 상단 모바일 관리자 헤더 (제주 소원사 모바일 법당 정통 다크골드 헤더 스타일) */}
      <header className="sticky top-0 z-40 bg-[#1B1815]/95 backdrop-blur-md text-[#FAF8F5] px-3.5 py-3 border-b-2 border-[#C59B27]/50 flex items-center justify-between gap-2 shadow-md shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2D241C] via-[#221C16] to-[#17130F] flex items-center justify-center shadow-[0_0_15px_rgba(245,208,97,0.35)] border border-[#C59B27]/60 p-1 shrink-0" title="제주 소원사 공식 심볼 (황금 연꽃)">
            <svg className="w-full h-full filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M20 5C20 5 15 14.5 15 21C15 23.8 17.2 26 20 26C22.8 26 25 23.8 25 21C25 14.5 20 5 20 5Z" fill="url(#adminHeaderGoldLotusGrad)" opacity="0.95" />
              <path d="M14 12C14 12 7.5 18.5 7.5 23C7.5 26.2 10.2 28 13.2 28C16.2 28 17.8 25.5 17.8 24C17.8 18.5 14 12 14 12Z" fill="url(#adminHeaderGoldLotusGrad)" opacity="0.82" />
              <path d="M26 12C26 12 32.5 18.5 32.5 23C32.5 26.2 29.8 28 26.8 28C23.8 28 22.2 25.5 22.2 24C22.2 18.5 26 12 26 12Z" fill="url(#adminHeaderGoldLotusGrad)" opacity="0.82" />
              <path d="M6.5 22.5C6.5 22.5 2.5 26 2.5 29C2.5 31.2 4.5 33 7.8 33C11.8 33 14.8 29.8 14.8 28C14.8 25.2 6.5 22.5 6.5 22.5Z" fill="url(#adminHeaderGoldLotusGrad)" opacity="0.65" />
              <path d="M33.5 22.5C33.5 22.5 37.5 26 37.5 29C37.5 31.2 35.5 33 32.2 33C28.2 33 25.2 29.8 25.2 28C25.2 25.2 33.5 22.5 33.5 22.5Z" fill="url(#adminHeaderGoldLotusGrad)" opacity="0.65" />
              <path d="M11.5 32C15.2 34.8 24.8 34.8 28.5 32C26.5 34.8 23.5 35.8 20 35.8C16.5 35.8 13.5 34.8 11.5 32Z" fill="url(#adminHeaderGoldLotusGrad)" />
              <defs>
                <linearGradient id="adminHeaderGoldLotusGrad" x1="5" y1="5" x2="35" y2="35" gradientUnits="userSpaceOnUse">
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
                모바일 관제 센터
              </span>
            </div>
            <p className="text-[10.5px] text-[#D6CEC2] truncate">
              {formatMemberDisplay(currentUser, { withHonorific: false }) || '관리자'}
              {getAdminLevel(currentUser) > 0 && (
                <span className="ml-1.5 text-[9.5px] px-1.5 py-0.2 rounded bg-[#C59B27]/25 text-[#F5D061] border border-[#C59B27]/40 font-bold">
                  {getAdminLevel(currentUser)}등급
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-[#2A2520] hover:bg-[#38312A] border border-[#C59B27]/40 text-[#F5D061] transition shadow-xs active:scale-95 cursor-pointer"
            title="실시간 장부 새로고침"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#F5D061] ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2A2520] hover:bg-[#38312A] border border-[#C59B27]/50 text-[#F5D061] text-[11px] font-bold whitespace-nowrap transition shadow-xs active:scale-95 cursor-pointer"
            title="관제창 닫기"
          >
            <X className="w-3.5 h-3.5 text-[#F5D061]" />
            <span>닫기</span>
          </button>
        </div>
      </header>

      {/* 2. 현대적 세그먼트 컨트롤 탭 (모바일 가로 스와이프 + PC 마우스 드래그·휠·화살표 지원) */}
      <nav className="bg-[#DDD5C5] px-1 pt-2 pb-1.5 border-b-2 border-[#C5BBA7] shadow-[0_2px_5px_rgba(0,0,0,0.04)] shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => scrollNavBy(-180)}
            aria-label="이전 탭 보기"
            className="shrink-0 w-6 h-9 rounded-lg bg-[#EDE6D8] hover:bg-white border border-[#C5BBA7] text-[#5C5346] flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div
            ref={navScrollRef}
            onWheel={handleNavWheel}
            onMouseDown={handleNavMouseDown}
            onMouseMove={handleNavMouseMove}
            onMouseUp={handleNavMouseUpOrLeave}
            onMouseLeave={handleNavMouseUpOrLeave}
            onClickCapture={handleNavClickCapture}
            className="flex-1 min-w-0 flex items-stretch gap-1.5 overflow-x-auto no-scrollbar pt-1 select-none cursor-grab active:cursor-grabbing"
          >
          {/* 1) 소원등 탭 (매일 아침 축원 명부 최우선) */}
          <button
            type="button"
            onClick={() => setActiveTab('lanterns')}
            className={`shrink-0 min-w-[76px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex flex-col items-center justify-center ${
              activeTab === 'lanterns'
                ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
            }`}
          >
            <div className="flex items-center gap-1 text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap">
              <Flame className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'lanterns' ? 'text-amber-600' : 'text-[#7A6F5D]'}`} />
              <span>소원등</span>
            </div>
            <div className="text-[13px] sm:text-sm font-black leading-tight mt-0.5 text-amber-800 whitespace-nowrap">
              {isAfterToday11AM ? '점등' : '오늘'} {todayLanterns.length}위
            </div>
          </button>

          {/* 2) 불사·상담 탭 */}
          <button
            type="button"
            onClick={() => setActiveTab('bulsa')}
            className={`shrink-0 min-w-[78px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex flex-col items-center justify-center relative ${
              activeTab === 'bulsa'
                ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
            }`}
          >
            {pendingBulsaCount > 0 && (
              <span
                className="absolute -top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm ring-2 ring-[#DDD5C5]"
                title={`미처리 대기 불사상담 ${pendingBulsaCount}건`}
              >
                {pendingBulsaCount}
              </span>
            )}
            <div className="flex items-center gap-1 text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap">
              <AlertCircle className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'bulsa' ? 'text-red-600' : 'text-[#7A6F5D]'}`} />
              <span>불사상담</span>
            </div>
            <div className="text-[13.5px] sm:text-sm font-black leading-tight mt-0.5 whitespace-nowrap">
              {bulsaInquiries.length}건
            </div>
          </button>

          {/* 3) 방문·공양 탭 */}
          <button
            type="button"
            onClick={() => setActiveTab('visits')}
            className={`shrink-0 min-w-[78px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex flex-col items-center justify-center relative ${
              activeTab === 'visits'
                ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
            }`}
          >
            {visitGroups.today.length > 0 && (
              <span
                className="absolute -top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-sky-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm ring-2 ring-[#DDD5C5]"
                title={`오늘 방문 예약 ${visitGroups.today.length}건`}
              >
                {visitGroups.today.length}
              </span>
            )}
            <div className="flex items-center gap-1 text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap">
              <Calendar className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'visits' ? 'text-sky-600' : 'text-[#7A6F5D]'}`} />
              <span>방문차담</span>
            </div>
            <div className="text-[13.5px] sm:text-sm font-black leading-tight mt-0.5 whitespace-nowrap">
              {visits.length}건
            </div>
          </button>

          {/* 4) 신도조회 탭 */}
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`shrink-0 min-w-[78px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex flex-col items-center justify-center ${
              activeTab === 'members'
                ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
            }`}
          >
            <div className="flex items-center gap-1 text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap">
              <Users className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'members' ? 'text-emerald-600' : 'text-[#7A6F5D]'}`} />
              <span>신도장부</span>
            </div>
            <div className="text-[13.5px] sm:text-sm font-black leading-tight mt-0.5 whitespace-nowrap">
              {members.length}명
            </div>
          </button>

          {/* 5) 공지관리 탭 */}
          <button
            type="button"
            onClick={() => setActiveTab('notices')}
            className={`shrink-0 min-w-[78px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex flex-col items-center justify-center ${
              activeTab === 'notices'
                ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
            }`}
          >
            <div className="flex items-center gap-1 text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap">
              <Megaphone className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'notices' ? 'text-[#C59B27]' : 'text-[#7A6F5D]'}`} />
              <span>공지관리</span>
            </div>
            <div className="text-[13.5px] sm:text-sm font-black leading-tight mt-0.5 whitespace-nowrap">
              {notices.length}건
            </div>
          </button>

          {/* 6) 설정 탭 (1·2·3등급 모두 무료 푸시 사용 가능 / 2·3번은 1등급 전용) */}
          {myAdminLevel >= 1 && myAdminLevel <= 3 && (
            <button
              type="button"
              onClick={() => setActiveTab('merit_policy')}
              className={`shrink-0 min-w-[78px] sm:flex-1 py-1.5 px-2.5 text-center rounded-lg transition cursor-pointer flex items-center justify-center ${
                activeTab === 'merit_policy'
                  ? 'bg-white text-[#1E1914] font-black shadow-[0_2px_6px_rgba(0,0,0,0.12)] border border-[#C5BBA7]'
                  : 'text-[#5C5346] hover:text-[#1E1914] hover:bg-black/5 font-bold'
              }`}
            >
              <div className="flex items-center gap-1 text-[12px] sm:text-xs font-bold leading-tight whitespace-nowrap">
                <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'merit_policy' ? 'text-amber-700' : 'text-[#7A6F5D]'}`} />
                <span>설정</span>
              </div>
            </button>
          )}
          </div>
          <button
            type="button"
            onClick={() => scrollNavBy(180)}
            aria-label="다음 탭 보기"
            className="shrink-0 w-6 h-9 rounded-lg bg-[#EDE6D8] hover:bg-white border border-[#C5BBA7] text-[#5C5346] flex items-center justify-center shadow-2xs transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* 3. 메인 콘텐츠 스크롤 영역 (밝은 아이보리 배경) */}
      <main className="flex-1 overflow-y-auto p-3 space-y-3 pb-20">
        {/* ============================================================== */}
        {/* 탭 1: 불사·제사·위패 상담 목록 (제주 소원사 CRM 고도화) */}
        {/* ============================================================== */}
        {activeTab === 'bulsa' && (
          <div className="space-y-3">
            {/* 1단 가로 스와이프 세그먼트 필터 바 (업무 흐름 5단계 + 맨 뒤 전체) */}
            <div className="bg-[#EDE9E1] p-1.5 rounded-xl flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs sm:text-[13px] snap-x">
              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('consulting')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'consulting'
                    ? 'bg-red-600 text-white font-black shadow-xs'
                    : 'text-red-700 hover:bg-white/60 font-bold'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                <span>대기</span>
                <span className="text-[11.5px] sm:text-xs font-black">({pendingBulsaCount})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('in_progress')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'in_progress'
                    ? 'bg-[#1E1914] text-amber-300 font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>상담중</span>
                <span className={`text-[11.5px] sm:text-xs font-black ${bulsaStatusFilter === 'in_progress' ? 'text-amber-300' : 'text-[#8C8375]'}`}>
                  ({inProgressBulsaCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('payment_pending')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'payment_pending'
                    ? 'bg-sky-700 text-white font-black shadow-xs'
                    : 'text-sky-800 hover:bg-white/60 font-bold'
                }`}
              >
                <span>입금대기</span>
                <span className={`text-[11.5px] sm:text-xs font-black ${bulsaStatusFilter === 'payment_pending' ? 'text-sky-100' : 'text-sky-700/80'}`}>
                  ({paymentPendingBulsaCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('completed')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'completed'
                    ? 'bg-[#1E1914] text-emerald-300 font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>완료</span>
                <span className={`text-[11.5px] sm:text-xs font-black ${bulsaStatusFilter === 'completed' ? 'text-emerald-300' : 'text-[#8C8375]'}`}>
                  ({completedBulsaCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('cancelled')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'cancelled'
                    ? 'bg-neutral-700 text-white font-black shadow-xs'
                    : 'text-neutral-600 hover:bg-white/60 font-bold'
                }`}
              >
                <span>보류/취소</span>
                <span className={`text-[11.5px] sm:text-xs font-black ${bulsaStatusFilter === 'cancelled' ? 'text-neutral-200' : 'text-neutral-500'}`}>
                  ({cancelledBulsaCount})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulsaStatusFilter('all')
                  setBulsaSubFilter('all')
                }}
                className={`py-2 px-3 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 snap-start ${
                  bulsaStatusFilter === 'all'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>전체</span>
                <span className={`text-[11.5px] sm:text-xs font-black ${bulsaStatusFilter === 'all' ? 'text-[#F5D061]' : 'text-[#8C8375]'}`}>
                  ({bulsaInquiries.length})
                </span>
              </button>
            </div>

            {/* 2단 CRM 빠른 필터 칩 (내 담당만 / 24시간 미응답 긴급) */}
            <div className="flex items-center gap-1.5 flex-wrap text-[11.5px]">
              <button
                type="button"
                onClick={() => setBulsaSubFilter((prev) => (prev === 'mine' ? 'all' : 'mine'))}
                className={`px-2.5 py-1 rounded-full border font-bold flex items-center gap-1 transition cursor-pointer ${
                  bulsaSubFilter === 'mine'
                    ? 'bg-[#2E2214] text-[#F5D061] border-[#2E2214]'
                    : 'bg-white text-[#5C4E3C] border-[#DDD3C1] hover:bg-[#FAF6EE]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>내 담당만 ({myAssignedBulsaCount})</span>
              </button>
              {overdueBulsaCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setBulsaStatusFilter('consulting')
                    setBulsaSubFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))
                  }}
                  className={`px-2.5 py-1 rounded-full border font-bold flex items-center gap-1 transition cursor-pointer ${
                    bulsaSubFilter === 'overdue'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                  }`}
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>🚨 24시간 경과 긴급 ({overdueBulsaCount})</span>
                </button>
              )}
            </div>

            {filteredBulsaList.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-[#E5DCB9] text-[#7A6B58] text-xs space-y-1 shadow-xs">
                <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600" />
                <p className="font-bold text-[#2E2214]">해당하는 상담 접수건이 없습니다.</p>
                <p className="text-[11px] text-[#8C7D6B]">새로운 상담 신청이 들어오면 실시간으로 카드가 생성됩니다.</p>
              </div>
            ) : (
              filteredBulsaList.map((p) => {
                const pid = String(p.db_id || p.id || '')
                const phone = p.believer_phone || ''
                const cleanPhone = phone.replace(/[^0-9]/g, '')
                const statusKey = getBulsaStatus(p)
                const isPending = statusKey === 'consulting'
                const isInProgress = statusKey === 'in_progress'
                const isPaymentPending = statusKey === 'payment_pending'
                const isDone = statusKey === 'completed'
                const isCancelled = statusKey === 'cancelled'
                const isOverdue = isBulsaOverdue24h(p)
                const isExpanded = expandedBulsaId === pid
                const logs = consultationLogsMap[pid] || []
                const agentName = p.agent_code ? memberNameByCode[String(p.agent_code)] || `#${p.agent_code}` : null
                const todayYmd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())
                const isFollowUpDue = p.follow_up_date && String(p.follow_up_date) <= todayYmd
                const draftMeta = crmDrafts[pid] || {
                  promised_amount: p.promised_amount ?? '',
                  depositor_name: p.depositor_name ?? '',
                  follow_up_date: p.follow_up_date ?? '',
                }

                return (
                  <div
                    key={pid}
                    className={`rounded-2xl p-3 border transition shadow-xs space-y-2 ${
                      isPending
                        ? 'bg-[#FFFDFB] border-red-300 ring-1 ring-red-100'
                        : isPaymentPending
                        ? 'bg-[#F8FBFF] border-sky-300'
                        : isInProgress
                        ? 'bg-white border-amber-300'
                        : isCancelled
                        ? 'bg-neutral-50 border-neutral-300 opacity-85'
                        : 'bg-white border-[#E8DEC8]'
                    }`}
                  >
                    {/* 상단 헤더: 성함 + 불사종목 뱃지 + 접수일시 */}
                    <div className="flex items-center justify-between gap-1.5 border-b border-[#F5EFE6] pb-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="text-[15px] sm:text-base font-black text-[#1F1710] truncate">
                          {p.believer_name || '신청 불자'}
                        </span>
                        <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF3DF] text-[#8A6510] border border-[#E5D399] shrink-0">
                          {p.wish_category || '불사상담'}
                        </span>
                        <span className="text-[11px] text-[#8C7D6B] font-mono shrink-0">
                          #{p.member_code || cleanPhone.slice(-8) || '-'}
                        </span>
                      </div>

                      {p.created_at && (
                        <span className="text-[#8C7D6B] flex items-center gap-1 text-[11px] font-mono shrink-0">
                          <Clock className="w-3 h-3 text-[#A89885]" />
                          {new Date(p.created_at).toLocaleDateString('ko-KR', {
                            month: 'numeric',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    {/* CRM 핵심 요약 뱃지 줄 (담당자 · 원천추천인 · 안내금액/입금자명 · 재연락일 · 24h경고) */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      {p.assigned_to_name ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                          👤 담당: {p.assigned_to_name}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-500 border border-neutral-200 font-semibold">
                          👤 담당 미배정
                        </span>
                      )}

                      {agentName && (
                        <span className="px-2 py-0.5 rounded-md bg-[#F6F1E6] text-[#6B5A42] border border-[#E4D8C1] font-semibold">
                          🔗 추천: {agentName}
                        </span>
                      )}

                      {isPaymentPending && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 border border-sky-300 font-black">
                          💳 입금대기
                        </span>
                      )}

                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded-md bg-neutral-200 text-neutral-700 border border-neutral-300 font-black">
                          ⚫ 보류/취소
                        </span>
                      )}

                      {p.promised_amount ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          💰 {Number(p.promised_amount).toLocaleString()}원
                          {p.depositor_name ? ` (입금자: ${p.depositor_name})` : ''}
                        </span>
                      ) : p.depositor_name ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          입금자: {p.depositor_name}
                        </span>
                      ) : null}

                      {p.follow_up_date && (
                        <span
                          className={`px-2 py-0.5 rounded-md border font-bold ${
                            isFollowUpDue
                              ? 'bg-orange-100 text-orange-800 border-orange-300'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          ⏰ {isFollowUpDue ? '재연락 도래' : '재연락'}: {String(p.follow_up_date).slice(5).replace('-', '/')}
                        </span>
                      )}

                      {isOverdue && (
                        <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 border border-red-300 font-black">
                          🚨 24h 경과
                        </span>
                      )}
                    </div>

                    {/* 발원 및 상담 메모 전문 */}
                    <div className="px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#EBE1CD]">
                      <p className="text-[13px] sm:text-[13.5px] text-[#2E2419] leading-relaxed whitespace-pre-line break-keep font-serif-kr">
                        {p.wish_text || '발원문 메모가 없습니다.'}
                      </p>
                    </div>

                    {/* 원터치 액션 버튼 바 (전화걸기, 문자하기, 번호복사) */}
                    <div className="grid grid-cols-3 gap-2 pt-0.5">
                      <a
                        href={cleanPhone ? `tel:${cleanPhone}` : '#'}
                        className={`py-2 rounded-xl text-xs sm:text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 transition ${
                          cleanPhone
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                            : 'bg-[#EEE8DB] text-[#9E907E] pointer-events-none'
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>전화걸기</span>
                      </a>

                      <a
                        href={
                          cleanPhone
                            ? `sms:${cleanPhone}?body=${encodeURIComponent(
                                `[제주 소원사 종무소]\n${p.believer_name} 불자님, 접수해 주신 [${p.wish_category}] 관련하여 안내차 연락드렸습니다.`
                              )}`
                            : '#'
                        }
                        className={`py-2 rounded-xl text-xs sm:text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 transition ${
                          cleanPhone
                            ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                            : 'bg-[#EEE8DB] text-[#9E907E] pointer-events-none'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>문자하기</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleCopyPhone(phone)}
                        className="py-2 rounded-xl bg-white hover:bg-[#F8F5ED] text-[#4A3D2D] text-xs sm:text-[12.5px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition border border-[#D5C9B3] shadow-2xs cursor-pointer"
                      >
                        {copiedPhone === phone ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">복사됨!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#7A6B58]" />
                            <span>번호복사</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* 5단계 진행 상태 변경 버튼 바 */}
                    <div className="pt-2 border-t border-[#F0ECE1] space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-bold text-[#7A6B58]">진행 상태 (5단계):</span>
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          {[
                            { key: 'consulting', label: '대기', active: 'bg-red-600 text-white border-red-600 font-black' },
                            { key: 'in_progress', label: '상담중', active: 'bg-amber-600 text-white border-amber-600 font-black' },
                            { key: 'payment_pending', label: '입금대기', active: 'bg-sky-600 text-white border-sky-600 font-black' },
                            { key: 'completed', label: '완료', active: 'bg-emerald-600 text-white border-emerald-600 font-black' },
                            { key: 'cancelled', label: '보류/취소', active: 'bg-neutral-600 text-white border-neutral-600 font-black' },
                          ].map((st) => {
                            const isActive = statusKey === st.key
                            return (
                              <button
                                key={st.key}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleUpdatePrayerStatus(pid, st.key)
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition cursor-pointer active:scale-95 ${
                                  isActive
                                    ? `${st.active} shadow-2xs`
                                    : 'bg-white text-[#6E6455] border-[#DDD5C5] hover:bg-[#FAF8F3]'
                                }`}
                              >
                                {st.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* 접이식 상담 일지 · 담당자/입금 관리 토글 바 */}
                      <button
                        type="button"
                        onClick={() => {
                          if (!isExpanded) {
                            setCrmDrafts((prev) => ({
                              ...prev,
                              [pid]: {
                                promised_amount: p.promised_amount ?? '',
                                depositor_name: p.depositor_name ?? '',
                                follow_up_date: p.follow_up_date ?? '',
                              },
                            }))
                            setExpandedBulsaId(pid)
                          } else {
                            setExpandedBulsaId(null)
                          }
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#F7F3EA] hover:bg-[#EFE9DC] border border-[#E5DAC6] text-[#4E3F2C] text-[11.5px] font-bold flex items-center justify-between transition cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#8A6510]" />
                          <span>상담 일지 · 담당/입금 관리</span>
                          {logs.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#8A6510] text-white text-[10px] font-black">
                              {logs.length}건
                            </span>
                          )}
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {/* 펼쳐진 CRM 상세 패널 */}
                      {isExpanded && (
                        <div className="p-2.5 rounded-xl bg-[#FBF9F4] border border-[#E2D6BE] space-y-3 text-xs">
                          {/* 1) 담당자 배정 / 이관 */}
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#ECE4D4]">
                            <span className="font-bold text-[#5C4B35] flex items-center gap-1 shrink-0">
                              <UserCheck className="w-3.5 h-3.5 text-[#8A6510]" />
                              담당자 지정
                            </span>
                            {myAdminLevel === 1 || myAdminLevel === 2 ? (
                              <select
                                value={p.assigned_to_code || ''}
                                onChange={(e) => {
                                  const selectedCode = e.target.value
                                  const staff = adminStaffList.find((m) => String(m.code) === selectedCode)
                                  const staffName = staff
                                    ? formatMemberDisplay(staff, { withHonorific: false })
                                    : ''
                                  handleAssignPrayer(pid, selectedCode, staffName)
                                }}
                                className="flex-1 max-w-[220px] px-2 py-1 rounded-lg bg-white border border-[#D8CCB6] text-[#2E2214] font-bold text-xs"
                              >
                                <option value="">미배정</option>
                                {adminStaffList.map((staff) => {
                                  const label = formatMemberDisplay(staff, { withHonorific: false })
                                  return (
                                    <option key={staff.code} value={String(staff.code)}>
                                      {label} ({getAdminLevel(staff)}등급)
                                    </option>
                                  )
                                })}
                              </select>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAssignPrayer(pid, myCode, myDisplayName)}
                                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11.5px] cursor-pointer"
                              >
                                🙋 내가 담당하기 ({myDisplayName})
                              </button>
                            )}
                          </div>

                          {/* 2) 안내금액 · 입금자명 · 재연락 예정일 */}
                          <div className="space-y-1.5 pb-2 border-b border-[#ECE4D4]">
                            <div className="font-bold text-[#5C4B35] flex items-center gap-1">
                              <Banknote className="w-3.5 h-3.5 text-emerald-700" />
                              입금·재연락 관리
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              <input
                                type="number"
                                inputMode="numeric"
                                placeholder="안내금액(원)"
                                value={draftMeta.promised_amount}
                                onChange={(e) =>
                                  setCrmDrafts((prev) => ({
                                    ...prev,
                                    [pid]: { ...draftMeta, promised_amount: e.target.value },
                                  }))
                                }
                                className="px-2 py-1.5 rounded-lg bg-white border border-[#D8CCB6] text-[11.5px] text-[#2E2214]"
                              />
                              <input
                                type="text"
                                placeholder="입금자명(다를때)"
                                value={draftMeta.depositor_name}
                                onChange={(e) =>
                                  setCrmDrafts((prev) => ({
                                    ...prev,
                                    [pid]: { ...draftMeta, depositor_name: e.target.value },
                                  }))
                                }
                                className="px-2 py-1.5 rounded-lg bg-white border border-[#D8CCB6] text-[11.5px] text-[#2E2214]"
                              />
                              <input
                                type="date"
                                value={draftMeta.follow_up_date}
                                onChange={(e) =>
                                  setCrmDrafts((prev) => ({
                                    ...prev,
                                    [pid]: { ...draftMeta, follow_up_date: e.target.value },
                                  }))
                                }
                                className="px-1.5 py-1.5 rounded-lg bg-white border border-[#D8CCB6] text-[11px] text-[#2E2214]"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSaveBulsaCrmMeta(pid)}
                              className="w-full py-1.5 rounded-lg bg-[#2E2214] hover:bg-[#1E160D] text-[#F5D061] font-bold text-[11.5px] cursor-pointer"
                            >
                              💾 금액 · 입금자명 · 재연락일 저장
                            </button>
                          </div>

                          {/* 3) 원터치 빠른 메모 태그 + 직접 한 줄 입력 */}
                          <div className="space-y-1.5">
                            <div className="font-bold text-[#5C4B35]">⚡ 원터치 빠른 상담 기록</div>
                            <div className="flex flex-wrap gap-1">
                              {QUICK_MEMO_TAGS.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => handleAddConsultationMemo(pid, tag)}
                                  className="px-2 py-1 rounded-md bg-white hover:bg-amber-50 border border-[#DDD1BC] text-[#4E3F2C] text-[11px] font-semibold active:scale-95 transition cursor-pointer"
                                >
                                  + {tag}
                                </button>
                              ))}
                            </div>

                            <div className="flex gap-1.5 pt-1">
                              <input
                                type="text"
                                placeholder="상담 내용 한 줄 입력 (작성자·시각 자동 기록)"
                                value={memoDrafts[pid] || ''}
                                onChange={(e) =>
                                  setMemoDrafts((prev) => ({ ...prev, [pid]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleAddConsultationMemo(pid)
                                  }
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8CCB6] text-xs text-[#2E2214]"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddConsultationMemo(pid)}
                                className="px-3 py-1.5 rounded-lg bg-[#8A6510] hover:bg-[#73530C] text-white font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Send className="w-3 h-3" />
                                기록
                              </button>
                            </div>
                          </div>

                          {/* 4) 상담 타임라인 로그 (삭제 불가 영구 기록) */}
                          <div className="space-y-1.5 pt-1 border-t border-[#ECE4D4]">
                            <div className="flex items-center justify-between text-[11px] text-[#8C7D6B]">
                              <span className="font-bold text-[#5C4B35]">📋 상담·변경 이력 타임라인</span>
                              <span>※ 책임 추적용 영구 기록</span>
                            </div>
                            {logs.length === 0 ? (
                              <p className="text-[11px] text-[#9A8C7A] py-2 text-center">
                                아직 기록된 상담 이력이 없습니다. 위 버튼이나 입력창으로 첫 기록을 남겨보세요.
                              </p>
                            ) : (
                              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                                {logs.map((log) => {
                                  const timeLabel = log.created_at
                                    ? new Date(log.created_at).toLocaleString('ko-KR', {
                                        timeZone: 'Asia/Seoul',
                                        month: 'numeric',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: false,
                                      })
                                    : ''
                                  const icon =
                                    log.action_type === 'status_change'
                                      ? '🔄'
                                      : log.action_type === 'assign'
                                      ? '👤'
                                      : log.action_type === 'payment'
                                      ? '💰'
                                      : '📝'
                                  const isSystemLog = log.action_type !== 'memo'
                                  return (
                                    <div
                                      key={log.id}
                                      className={`p-2 rounded-lg border text-[11.5px] space-y-0.5 ${
                                        isSystemLog
                                          ? 'bg-[#F3F6FA] border-[#D5E0EE]'
                                          : 'bg-white border-[#EAE1D0]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between text-[10.5px] text-[#8C7D6B] gap-1">
                                        <span className="font-bold text-[#5C4B35] flex items-center gap-1 flex-wrap">
                                          <span>{icon} {log.author_name || '관리자'}</span>
                                          <span
                                            className={`px-1.5 py-0.2 rounded text-[9.5px] font-extrabold ${
                                              isSystemLog
                                                ? 'bg-sky-100 text-sky-800'
                                                : 'bg-amber-100 text-amber-900'
                                            }`}
                                          >
                                            {isSystemLog ? '시스템' : '상담일지'}
                                          </span>
                                        </span>
                                        <span className="font-mono shrink-0">{timeLabel}</span>
                                      </div>
                                      <p className={`leading-snug break-keep ${isSystemLog ? 'text-[#2B3D52] font-semibold' : 'text-[#2E2214]'}`}>
                                        {log.memo}
                                      </p>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* 탭 2: 도량 방문 & 공양 예약 목록 */}
        {/* ============================================================== */}
        {activeTab === 'visits' && (
          <div className="space-y-3">
            {/* 2026 최신 세그먼트 필터 바 (방문·공양: 오늘 우선 배치 & 전체 / 내일 / 모레 / 글피) */}
            <div className="bg-[#EDE9E1] p-1.5 rounded-xl grid grid-cols-5 gap-1 text-[12px] sm:text-xs">
              <button
                type="button"
                onClick={() => setVisitDateFilter('today')}
                className={`py-2 px-0.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  visitDateFilter === 'today'
                    ? 'bg-sky-700 text-white font-black shadow-xs'
                    : 'text-sky-900 hover:bg-white/60 font-bold'
                }`}
              >
                <span>오늘</span>
                <span className={`text-[11px] sm:text-xs font-black ${visitDateFilter === 'today' ? 'text-amber-300' : 'text-sky-700'}`}>
                  ({visitGroups.today.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVisitDateFilter('all')}
                className={`py-2 px-0.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  visitDateFilter === 'all'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>전체</span>
                <span className={`text-[11px] sm:text-xs font-black ${visitDateFilter === 'all' ? 'text-[#F5D061]' : 'text-[#8C8375]'}`}>
                  ({visits.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVisitDateFilter('tomorrow')}
                className={`py-2 px-0.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  visitDateFilter === 'tomorrow'
                    ? 'bg-[#1E1914] text-sky-300 font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>내일</span>
                <span className={`text-[11px] sm:text-xs font-black ${visitDateFilter === 'tomorrow' ? 'text-sky-300' : 'text-[#8C8375]'}`}>
                  ({visitGroups.tomorrow.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVisitDateFilter('afterTomorrow')}
                className={`py-2 px-0.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  visitDateFilter === 'afterTomorrow'
                    ? 'bg-[#1E1914] text-sky-300 font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>모레</span>
                <span className={`text-[11px] sm:text-xs font-black ${visitDateFilter === 'afterTomorrow' ? 'text-sky-300' : 'text-[#8C8375]'}`}>
                  ({visitGroups.afterTomorrow.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVisitDateFilter('geulpi')}
                className={`py-2 px-0.5 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  visitDateFilter === 'geulpi'
                    ? 'bg-[#1E1914] text-sky-300 font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>글피</span>
                <span className={`text-[11px] sm:text-xs font-black ${visitDateFilter === 'geulpi' ? 'text-sky-300' : 'text-[#8C8375]'}`}>
                  ({visitGroups.geulpi.length})
                </span>
              </button>
            </div>

            {currentVisits.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-[#E5DCB9] text-[#7A6B58] text-xs space-y-2 shadow-xs">
                <Calendar className="w-7 h-7 mx-auto text-sky-600" />
                <p className="font-bold text-[#2E2214]">
                  {visitDateFilter === 'all' && '등록된 사찰 방문·차담 예약이 없습니다.'}
                  {visitDateFilter === 'today' && '오늘 예정된 사찰 방문·차담 예약이 없습니다.'}
                  {visitDateFilter === 'tomorrow' && '내일 예정된 사찰 방문·차담 예약이 없습니다.'}
                  {visitDateFilter === 'afterTomorrow' && '모레 예정된 사찰 방문·차담 예약이 없습니다.'}
                  {visitDateFilter === 'geulpi' && '글피 및 이후 예정된 사찰 방문·차담 예약이 없습니다.'}
                </p>
                {visitDateFilter !== 'all' && visits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisitDateFilter('all')}
                    className="inline-block px-3 py-1 bg-[#FAF5EB] hover:bg-[#F2EADA] text-sky-800 rounded-lg border border-[#DDD3BF] font-bold text-[11px] transition cursor-pointer"
                  >
                    전체 예약 ({visits.length}건) 보기
                  </button>
                )}
              </div>
            ) : (
              currentVisits.map((v) => {
                const phone = v.visitor_phone || ''
                const cleanPhone = phone.replace(/[^0-9]/g, '')

                return (
                  <div
                    key={v.id}
                    className="rounded-2xl p-3.5 bg-white border border-[#E5DEC8] space-y-2.5 shadow-xs"
                  >
                    {/* 1) 상단: 성함 및 일체형 단일 뱃지 */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#F4EFE6] pb-2">
                      <span className="text-base font-black text-[#241E17] truncate">
                        {v.visitor_name || '방문 불자님'}
                      </span>

                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#FAF5EB] text-[#8A6510] border border-[#E8DEC8] shrink-0 whitespace-nowrap">
                        {formatVisitPurpose(v.visit_purpose)} · {v.headcount || 1}명
                      </span>
                    </div>

                    {/* 2) 방문 일시 & D-Day 뱃지 (상태 중복 제거 및 방문 시점 강조) */}
                    <div className="flex items-center justify-between text-xs font-bold text-[#1E1914] bg-[#F7F4EE] px-2.5 py-1.5 rounded-xl border border-[#EDE7D9]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                        <span>{v.visit_date} {v.visit_time}</span>
                      </div>
                      {getVisitDDayBadge(v.visit_date)}
                    </div>

                    {/* 3) 요청 메모 (있을 때만 깔끔하고 콤팩트하게) */}
                    {v.memo && (
                      <div className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#EFEAE1] text-[11.5px] text-[#524436] font-serif-kr leading-relaxed">
                        “{v.memo}”
                      </div>
                    )}

                    {/* 4) 버튼 영역: 전화번호 + 2열 소통/관리 (콤팩트 다이어트) */}
                    <div className="space-y-1.5 pt-0.5">
                      {/* 전화번호 바 (슬림 & 정돈) */}
                      {phone && (
                        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#F7F5EE] border border-[#EAE3D2] text-xs">
                          <div className="flex items-center gap-1.5 text-[#5C4F3D]">
                            <span className="font-bold text-[10.5px] text-[#8A6510]">연락처</span>
                            <span className="font-mono text-xs font-black text-[#241E17] tracking-tight">{phone}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(phone)}
                            className="px-2 py-0.5 rounded-lg bg-white border border-[#DDD3BF] text-[10.5px] font-bold text-[#5C4D3B] hover:bg-[#FAF8F5] active:scale-95 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                            title="전화번호 복사"
                          >
                            {copiedPhone === phone ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-700">복사됨</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 text-[#8C7D6B]" />
                                <span>복사</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* 1열: 원터치 소통 액션 (균형 잡힌 2분할, 콤팩트 높이) */}
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={cleanPhone ? `tel:${cleanPhone}` : '#'}
                          className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>전화 연결</span>
                        </a>

                        <a
                          href={
                            cleanPhone
                              ? `sms:${cleanPhone}?body=${encodeURIComponent(
                                  `[제주 소원사]
${v.visitor_name} 불자님, ${v.visit_date} ${v.visit_time} 사찰 방문 및 차담 예약 확인차 연락드렸습니다.`
                                )}`
                              : '#'
                          }
                          className="py-2 rounded-xl bg-[#241E17] hover:bg-[#383025] text-[#F5D061] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition shadow-xs"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#F5D061]" />
                          <span>문자 발송</span>
                        </a>
                      </div>

                      {/* 2열: 예약 상태 실시간 변경 4분할 세그먼트 버튼 (선택된 것만 컬러 포인트, 미선택은 단정한 웜그레이) */}
                      <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-[#F4EFE6] text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleUpdateVisitStatus(v.id, 'reserved')}
                          className={`py-1.5 rounded-lg border text-center transition cursor-pointer font-bold ${
                            !v.status || v.status === 'reserved'
                              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                              : 'bg-white text-[#6E6455] border-[#DDD5C5] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          접수대기
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateVisitStatus(v.id, 'confirmed')}
                          className={`py-1.5 rounded-lg border text-center transition cursor-pointer font-bold ${
                            v.status === 'confirmed'
                              ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                              : 'bg-white text-[#6E6455] border-[#DDD5C5] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          예약확정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateVisitStatus(v.id, 'completed')}
                          className={`py-1.5 rounded-lg border text-center transition cursor-pointer font-bold ${
                            v.status === 'completed'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-[#6E6455] border-[#DDD5C5] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          방문완료
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateVisitStatus(v.id, 'cancelled')}
                          className={`py-1.5 rounded-lg border text-center transition cursor-pointer font-semibold ${
                            v.status === 'cancelled'
                              ? 'bg-gray-600 text-white border-gray-600 shadow-xs'
                              : 'bg-white text-[#6E6455] border-[#DDD5C5] hover:bg-[#FAF8F3]'
                          }`}
                        >
                          예약취소
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* 탭 3: 실시간 대웅전 소원등 명부 */}
        {/* ============================================================== */}
        {activeTab === 'lanterns' && (
          <div className="space-y-3">
            {/* 소원등 하위메뉴 3분할 세그먼트 바 (09:00 마감 · 10:00 예불 · 11:00 회향 정밀 연동) */}
            <div className="bg-[#EDE9E1] p-1.5 rounded-xl grid grid-cols-3 gap-1 text-[12px] sm:text-[13px] font-bold">
              <button
                type="button"
                onClick={() => setLanternFilter('today')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  lanternFilter === 'today'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <Flame className={`w-3.5 h-3.5 shrink-0 ${lanternFilter === 'today' ? 'text-amber-400' : 'text-[#8C8375]'}`} />
                <span>{isAfterToday11AM ? '내일 축원' : '오늘 축원'}</span>
                <span className={`text-[11.5px] font-black ${lanternFilter === 'today' ? 'text-amber-300' : 'text-[#8C8375]'}`}>
                  ({todayLanterns.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLanternFilter('extinguished')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  lanternFilter === 'extinguished'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>오늘 회향</span>
                <span className={`text-[11.5px] font-black ${lanternFilter === 'extinguished' ? 'text-[#F5D061]' : 'text-[#8C8375]'}`}>
                  ({todaySasiRoster.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLanternFilter('all')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                  lanternFilter === 'all'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>전체</span>
                <span className={`text-[11.5px] font-black ${lanternFilter === 'all' ? 'text-[#F5D061]' : 'text-[#8C8375]'}`}>
                  ({regularLanterns.length})
                </span>
              </button>
            </div>

            {/* 09:00 마감 기준 안내 한 줄 */}
            <p className="text-[11px] text-[#7A6B58] px-1">
              {lanternFilter === 'extinguished'
                ? '※ 어제 09:00 ~ 오늘 08:59 접수분 · 매일 저녁 7시(19:00) 미발송·미재점등 불자님께 자동 일괄 발송됩니다.'
                : lanternFilter === 'today'
                ? isAfterToday11AM
                  ? '※ 오늘 오전 09:00 이후 접수분 (내일 오전 10시 사시예불 축원 예정 · 점등 중)'
                  : '※ 어제 09:00 ~ 오늘 08:59 마감 기준 (오늘 오전 10시 사시예불 축원 명부)'
                : '※ 누적 전체 소원등 이력 (매일 오전 09:00 마감 · 10:00 사시예불 · 19:00 회향 알림톡 자동 발송)'}
            </p>

            {/* 축원 명부 A4 격식 출력 버튼 + 스님 카톡 전달용 복사 버튼 */}
            {(lanternFilter === 'today' || lanternFilter === 'extinguished') && (
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => setIsChugwonPrintOpen(true)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#2A2218] via-[#1E1914] to-[#2A2218] hover:brightness-110 text-[#F5D061] border border-[#D4AF37]/60 shadow-sm flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-extrabold active:scale-[0.99] transition cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#F5D061] shrink-0" />
                  <span className="truncate">
                    {lanternFilter === 'extinguished' || !isAfterToday11AM
                      ? `오늘 축원 명부 출력 (표지+${printableLanterns.length}위)`
                      : `내일 축원 명부 출력 (현재 ${printableLanterns.length}위)`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyTodayRosterForKakao}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 active:scale-95 transition cursor-pointer shadow-xs whitespace-nowrap ${
                    copiedKakaoRoster
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-[#FEE500] hover:brightness-95 text-[#191919] border-[#E5CE00]'
                  }`}
                  title="스님·종무소 카톡방 전달용 명부 텍스트 복사"
                >
                  {copiedKakaoRoster ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>복사됨</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>카톡 복사</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* 💛 오늘 오전 11시 소등된 미발송 신도 일괄 회향 알림톡 발송 바 */}
            {(() => {
              const unsentTargets = currentLanterns.filter((p) => {
                const cPhone = String(p.believer_phone || '').replace(/[^0-9]/g, '')
                return (
                  cPhone.length >= 9 &&
                  !alimtalkOptOutPhones.has(cPhone) &&
                  checkToday11AmExtinguished(p) &&
                  !reLitPhonesAfterToday11AM.has(cPhone) &&
                  !getAlimtalkSentInfo(p)
                )
              })
              if (unsentTargets.length === 0) return null
              return (
                <button
                  type="button"
                  disabled={isBulkSendingAlimtalk}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `오늘 오전 11시 소등(회향)된 미발송 불자님 ${unsentTargets.length}명께 공식 카카오 '사시예불 축원 회향 안내' 알림톡을 일괄 발송하시겠습니까?`
                      )
                    ) {
                      return
                    }
                    setIsBulkSendingAlimtalk(true)
                    let okCount = 0
                    let errCount = 0
                    for (const target of unsentTargets) {
                      const pid = String(target.id || target.db_id || '')
                      const cPhone = String(target.believer_phone || '').replace(/[^0-9]/g, '')
                      const cName = String(target.believer_name || '불자')
                        .replace(/\s*\((?:기원)?대상\s*:[^)]*\)/gi, '')
                        .trim()
                      const res = await notifySasiYebulCompletion({
                        believerName: cName,
                        believerPhone: cPhone,
                        category: target.wish_category || '소원성취',
                        wishText: target.wish_text || '',
                      })
                      if (res?.mode === 'live') {
                        markAlimtalkSent(pid)
                        okCount++
                      } else {
                        errCount++
                      }
                    }
                    setIsBulkSendingAlimtalk(false)
                    if (errCount === 0) {
                      showToast(`💛 총 ${okCount}명 불자님께 카카오 회향 알림톡 일괄 발송 완료!`)
                    } else {
                      showToast(`⚠️ ${okCount}명 발송 완료 / ${errCount}명 실패 (솔라피 잔액·설정 확인)`)
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FEE500] hover:bg-[#f5dc00] disabled:opacity-60 text-[#191919] border border-[#E5CE00] shadow-xs flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-black active:scale-[0.99] transition cursor-pointer"
                >
                  <span>
                    {isBulkSendingAlimtalk
                      ? '💛 카카오 회향 알림톡 일괄 발송 중...'
                      : `💛 오늘 11시 소등 미발송 ${unsentTargets.length}명 일괄 회향 알림톡 보내기`}
                  </span>
                </button>
              )
            })()}

            {currentLanterns.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-[#E5DCB9] text-[#7A6B58] text-xs space-y-2 shadow-xs">
                <Flame className="w-7 h-7 mx-auto text-amber-600" />
                <p className="font-bold text-[#2E2214]">
                  {lanternFilter === 'today'
                    ? '오늘 대웅전 사시예불 축원 대상 소원등이 없습니다.'
                    : '등록된 1일 소원등이 없습니다.'}
                </p>
                {lanternFilter === 'today' && regularLanterns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setLanternFilter('all')}
                    className="inline-block px-3 py-1 bg-[#FAF5EB] hover:bg-[#F2EADA] text-amber-900 rounded-lg border border-[#DDD3BF] font-bold text-[11px] transition cursor-pointer"
                  >
                    누적 전체 소원등 ({regularLanterns.length}위) 보기
                  </button>
                )}
              </div>
            ) : (
              currentLanterns.map((p, idx) => {
                const phone = p.believer_phone || ''
                const cleanPhone = phone.replace(/[^0-9]/g, '')

                // 현재 점등 유효 여부 (오늘 09:00 이후 접수 = 내일 예불 점등 중 / 11시 전 어제 09:00~오늘 08:59 = 오늘 예불 점등 중)
                const pTimeMs = p.created_at ? new Date(p.created_at).getTime() : NaN
                const today9AM = getToday9AmMs()
                const yesterday9AM = today9AM - 24 * 60 * 60 * 1000
                const isNextSasiLit = !isNaN(pTimeMs) && pTimeMs >= today9AM
                const isTodaySasiLit = !isNaN(pTimeMs) && !isAfterToday11AM && pTimeMs >= yesterday9AM && pTimeMs < today9AM
                const isTodayPrayer = isNextSasiLit || isTodaySasiLit

                // 신도 장부 연동 사주 간지·생년월일·거주지역 표기 (있는 경우에만 표시)
                const matchedMember = (members || []).find((m) => {
                  if (!m) return false
                  if (p.member_code && m.code === p.member_code) return true
                  const mPhone = String(m.phone || '').replace(/[^0-9]/g, '')
                  return cleanPhone.length >= 8 && mPhone && mPhone.slice(-8) === cleanPhone.slice(-8)
                })
                const rawBirth = String(p.birth_date || matchedMember?.birth_date || '').trim()
                const regionText = String(p.address || matchedMember?.address || '').trim()
                let sajuBadgeText = ''
                if (rawBirth || regionText) {
                  let birthPart = ''
                  let ganjiPart = ''
                  if (rawBirth) {
                    const { ganji, animal } = computeZodiacAndGanji(rawBirth)
                    const bDigits = rawBirth.replace(/[^0-9]/g, '')
                    const fBirth =
                      bDigits.length === 8
                        ? `${bDigits.slice(0, 4)}.${bDigits.slice(4, 6)}.${bDigits.slice(6, 8)}`
                        : rawBirth.replace(/-/g, '.')
                    const cal = String(p.lunar_solar || matchedMember?.lunar_solar || '').trim()
                    const ganjiLabel = ganji ? (ganji.endsWith('생') ? ganji : `${ganji}생`) : ''
                    const animalLabel = animal ? (animal.endsWith('띠') ? animal : `${animal}띠`) : ''
                    birthPart = `${cal ? `${cal} ` : ''}${fBirth}`
                    ganjiPart = ganjiLabel ? `${ganjiLabel}${animalLabel ? `(${animalLabel})` : ''}` : ''
                  }
                  const gender = String(matchedMember?.gender || '').trim()
                  sajuBadgeText = [birthPart, ganjiPart, gender, regionText]
                    .filter(Boolean)
                    .join(' · ')
                }

                return (
                  <div
                    key={p.id || p.db_id}
                    className="rounded-2xl p-3.5 bg-white border border-[#E8DEC8] space-y-2 shadow-xs"
                  >
                    {/* 상단: 1줄(좌: 번호 + 성함 / 우: 접수 날짜), 2줄(좌: 사주 간지·지역 / 우: 기원 분야) */}
                    <div className="border-b border-[#F5EFE6] pb-1.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] sm:text-base font-black text-[#2E2214] truncate">
                          <span className="inline-block mr-1.5 text-xs font-mono font-extrabold px-1.5 py-0.5 rounded bg-[#2E2214] text-[#F5D061] align-middle">
                            {idx + 1}
                          </span>
                          🕯️ {p.believer_name}
                        </span>
                        {p.created_at && (
                          <span className="text-[11px] text-[#8C7D6B] font-mono shrink-0 px-1.5 py-0.2 rounded bg-[#F7F4EE] border border-[#EAE3D2]">
                            {formatLanternDate(p.created_at)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          {sajuBadgeText && (
                            <span className="inline-block text-[11px] text-[#7A5608] font-bold px-1.5 py-0.5 rounded bg-[#FAF4E3] border border-[#E5D399]">
                              {sajuBadgeText}
                            </span>
                          )}
                        </div>
                        <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF3DF] text-[#8A6510] border border-[#E5D399] shrink-0 ml-auto">
                          {p.wish_category || '가족건강'}
                        </span>
                      </div>
                    </div>

                    {/* 발원문 내용 */}
                    <p className="text-[13px] sm:text-[13.5px] text-[#3D3328] line-clamp-3 font-serif-kr leading-relaxed px-1">
                      “{p.wish_text}”
                    </p>

                    {/* 하단: 실시간 축원 상태 (오늘 축원은 강조, 과거 지난 축원은 회향완료 표시) */}
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#F0ECE1] text-xs sm:text-[12.5px] text-[#7A6B58]">
                      <span className="font-medium">
                        {p.wish_category?.includes('인등') || p.prayer_type === 'indeung_1yr' ? (
                          <span className="text-[#8A6510] font-bold">대웅전 1년 인등 (365일 사시예불 축원)</span>
                        ) : p.wish_category?.includes('100일') || p.prayer_type === 'prayer_100d' ? (
                          <span className="text-[#8A6510] font-bold">100일 특별기도 (사시예불 축원)</span>
                        ) : checkToday11AmExtinguished(p) ? (
                          reLitPhonesAfterToday11AM.has(cleanPhone) ? (
                            <span className="text-amber-700 font-bold">
                              🕯️ 오늘 11시 회향 · 오늘 재점등 완료
                            </span>
                          ) : getAlimtalkSentInfo(p) ? (
                            <span className="text-emerald-700 font-bold">
                              ✓ 오늘 11시 회향·소등 (알림톡 발송완료)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#8A6510] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              오늘 11시 회향·소등 (알림톡 대기)
                            </span>
                          )
                        ) : isTodayPrayer ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            점등 중 · 다음 오전 10시 사시예불 예정
                          </span>
                        ) : (
                          <span className="text-[#8C8273]">
                            ✓ 사시예불 축원 회향완료
                          </span>
                        )}
                      </span>
                      {cleanPhone && (() => {
                        const cleanName = (p.believer_name || '불자')
                          .replace(/\s*\((?:기원)?대상\s*:[^)]*\)/gi, '')
                          .trim()
                        const catLabel = p.wish_category || '소원성취'
                        const smsBody = `[제주 소원사] ${cleanName} 불자님, 오늘 오전 10시 대웅전 사시예불에서 ${catLabel} 발원이 원만히 축원 회향되었습니다. 부처님의 자비 가피가 늘 함께하시기를 기원합니다. 🙏`
                        const prayerKey = String(p.id || p.db_id || '')
                        const sentRecord = getAlimtalkSentInfo(p)
                        const isAlreadyReLitToday = reLitPhonesAfterToday11AM.has(cleanPhone)
                        const isOptedOut = alimtalkOptOutPhones.has(cleanPhone)
                        const canSendAlimtalk = checkToday11AmExtinguished(p) && !isAlreadyReLitToday && !isOptedOut
                        return (
                          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                            {isOptedOut ? (
                              <span
                                className="px-2 py-1 rounded-md bg-neutral-100 text-neutral-500 border border-neutral-200 font-bold text-[11px] flex items-center gap-1 cursor-default"
                                title="신도 알림톡 수신 거부 설정됨"
                              >
                                🔕 알림톡 거부
                              </span>
                            ) : sentRecord ? (
                              <span
                                className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11.5px] flex items-center gap-1 cursor-default"
                                title="이미 회향 알림톡 발송 완료 (중복 발송 방지)"
                              >
                                ✅ 알림톡 발송 ({sentRecord.sentAt})
                              </span>
                            ) : isAlreadyReLitToday && checkToday11AmExtinguished(p) ? (
                              <span
                                className="px-2 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11.5px] flex items-center gap-1 cursor-default"
                                title="오늘 11시 이후 이미 새 소원등을 켜셔서 회향 알림톡에서 자동 제외됨"
                              >
                                🕯️ 재점등 완료
                              </span>
                            ) : canSendAlimtalk ? (
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation()
                                  if (!window.confirm(`[${cleanName}] 불자님(${cleanPhone})께 공식 카카오 '사시예불 축원 회향 안내' 알림톡을 발송하시겠습니까?`)) return
                                  const res = await notifySasiYebulCompletion({
                                    believerName: cleanName,
                                    believerPhone: cleanPhone,
                                    category: catLabel,
                                    wishText: p.wish_text || '',
                                  })
                                  if (res?.mode === 'live') {
                                    markAlimtalkSent(prayerKey)
                                    showToast(`💛 [${cleanName}] 불자님께 카카오 회향 알림톡 발송 완료!`)
                                  } else if (res?.mode === 'error') {
                                    showToast(`⚠️ 알림톡 발송 오류: ${res.error || '솔라피 설정 확인 필요'}`)
                                  } else {
                                    showToast(`📋 전산 기록 완료 (Vercel에 SOLAPI API 키 등록 시 실제 카톡 발송)`)
                                  }
                                }}
                                className="px-2 py-1 rounded-md bg-[#FEE500] hover:bg-[#f5dc00] text-[#191919] font-extrabold text-[11.5px] flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 transition"
                                title="오늘 11시 소등된 신도님께 공식 카카오 회향 알림톡 발송"
                              >
                                💛 알림톡 회향
                              </button>
                            ) : null}
                            <a
                              href={`sms:${cleanPhone}?body=${encodeURIComponent(smsBody)}`}
                              className="text-sky-700 hover:underline flex items-center gap-1 font-bold text-xs"
                              title="사시예불 회향 감사 문자 보내기"
                            >
                              <MessageSquare className="w-3.5 h-3.5 inline text-sky-600" />
                              문자
                            </a>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="text-[#8A6510] hover:underline flex items-center gap-1 font-bold text-xs"
                            >
                              <Phone className="w-3.5 h-3.5 inline text-emerald-600" />
                              통화
                            </a>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* 탭 4: 신도 빠른 검색 & 간편 등록 */}
        {/* ============================================================== */}
        {activeTab === 'members' && (
          <div className="space-y-3">
            {isLevel3PrivacyMode && (
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-[11px] text-amber-900 font-bold">
                🔒 3등급 개인정보 보호 모드 — 성함·연락처 중간 마스킹 적용 (수정·번호복사는 1·2등급 전용)
              </div>
            )}
            {/* 상단 검색창 및 신규등록 버튼 */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7D6B]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="신도 성함, 법명, 번호 뒷자리 검색..."
                  className="w-full bg-white border border-[#DDD3BF] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#2E2214] placeholder-[#9E907E] focus:outline-none focus:border-[#C59B27] shadow-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterOpen(true)}
                className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] text-xs font-bold flex items-center gap-1 active:scale-95 transition shadow-xs whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>간편등록</span>
              </button>
            </div>

            {/* 4분할 세그먼트 정렬 바 (최근순 / 이름순 / 가족순 / 정진순) */}
            <div className="bg-[#EDE9E1] p-1.5 rounded-xl grid grid-cols-4 gap-1.5 text-[12px] sm:text-xs">
              <button
                type="button"
                onClick={() => setMemberSort('recent')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  memberSort === 'recent'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>최근등록</span>
              </button>

              <button
                type="button"
                onClick={() => setMemberSort('name')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  memberSort === 'name'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>이름(ㄱ-ㅎ)</span>
              </button>

              <button
                type="button"
                onClick={() => setMemberSort('family')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  memberSort === 'family'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>인연신도순</span>
              </button>

              <button
                type="button"
                onClick={() => setMemberSort('merit')}
                className={`py-2 px-1 rounded-lg text-center transition cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap ${
                  memberSort === 'merit'
                    ? 'bg-[#1E1914] text-[#F5D061] font-black shadow-xs'
                    : 'text-[#5C5446] hover:bg-white/60 font-bold'
                }`}
              >
                <span>정진공덕순</span>
              </button>
            </div>

            {/* 신도 목록 */}
            <div className="space-y-2">
              {sortedAndSearchedMembers.map((m) => {
                const phone = m.phone || ''
                const cleanPhone = phone.replace(/[^0-9]/g, '')
                const displayMember = isLevel3PrivacyMode
                  ? { ...m, name: maskNameForPrivacy(m.name) }
                  : m
                const displayPhone = isLevel3PrivacyMode ? maskPhoneForPrivacy(phone) : phone
                const displayCode = isLevel3PrivacyMode ? maskCodeForPrivacy(m.code) : m.code
                const referrerCode = m.parent_code ? String(m.parent_code) : ''
                const rawReferrerName =
                  referrerCode && referrerCode !== String(m.code)
                    ? memberNameByCode[referrerCode] || `#${referrerCode}`
                    : ''
                const referrerShortName = rawReferrerName
                  ? rawReferrerName.startsWith('#')
                    ? rawReferrerName
                    : rawReferrerName.split(/[\s(]/)[0]
                  : ''
                const referrerLabel =
                  referrerShortName && isLevel3PrivacyMode && !referrerShortName.startsWith('#')
                    ? maskNameForPrivacy(referrerShortName)
                    : referrerShortName
                return (
                  <div
                    key={m.code || m.id}
                    className="p-3.5 rounded-xl bg-white border border-[#E8DEC8] flex items-center justify-between gap-2 shadow-xs"
                  >
                    <div
                      onClick={() => {
                        if (!isLevel3PrivacyMode) handleOpenEditModal(m)
                      }}
                      className={`min-w-0 flex-1 ${isLevel3PrivacyMode ? 'cursor-default' : 'cursor-pointer active:opacity-75 transition'}`}
                      title={isLevel3PrivacyMode ? '3등급 개인정보 보호 열람 전용' : '신도 상세 정보 확인 및 수정'}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-sm font-bold text-[#2E2214] ${isLevel3PrivacyMode ? '' : 'hover:text-[#C59B27] transition'}`}>
                          {formatMemberDisplay(displayMember, { withHonorific: false })}
                        </span>
                        {getAdminLevel(m) > 0 && (
                          <span className="text-[10px] font-extrabold text-[#1C140A] bg-[#F5D061] px-1.5 py-0.2 rounded border border-[#C59B27]">
                            관리 {getAdminLevel(m)}등급
                          </span>
                        )}
                        {m.believer_grade && m.believer_grade !== '일반' && (
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            {m.believer_grade}
                          </span>
                        )}
                        {m.alimtalk_opt_in === false && (
                          <span className="text-[10px] font-bold text-neutral-500 bg-neutral-100 px-1.5 py-0.2 rounded border border-neutral-200" title="알림톡 수신 거부">
                            🔕
                          </span>
                        )}
                        <span className="text-[10.5px] text-[#8C7D6B] font-mono">#{displayCode}</span>
                        {!isLevel3PrivacyMode && (
                          <span className="text-[9.5px] text-[#9A7618] font-bold bg-[#FAF5EB] px-1.5 py-0.2 rounded border border-[#E8DEC8] flex items-center gap-0.5 shadow-2xs">
                            <Edit3 className="w-2.5 h-2.5" />
                            수정
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-[#7A6B58] flex-wrap">
                        <span className="font-medium text-[#40362C]">{displayPhone}</span>
                        {referrerLabel && (
                          <span className="text-[#6B5A42] bg-[#F6F1E6] px-1.5 py-0.2 rounded border border-[#E4D8C1] font-semibold text-[10px]">
                            🔗 소개: {referrerLabel}
                          </span>
                        )}
                        {Number(m.believers_count) > 0 && (
                          <span className="text-sky-800 bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 font-bold text-[10px]">
                            인연신도 {m.believers_count}명
                          </span>
                        )}
                        {Number(m.merit_count) > 0 && (
                          <span className="text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 font-bold text-[10px]">
                            {Number(m.merit_count).toLocaleString()} 공덕
                          </span>
                        )}
                      </div>
                      {renderMemberActivityOrMemo(m.family_memo)}
                    </div>

                    {/* 원터치 3대 액션: 통화 / 문자 / 번호복사 (1·2등급 전용 — 3등급 개인정보 보호) */}
                    {!isLevel3PrivacyMode && (
                    <div className="flex items-center gap-1 shrink-0">
                      {cleanPhone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center active:scale-95 transition shadow-xs cursor-pointer"
                          title="전화걸기"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {cleanPhone && (
                        <a
                          href={`sms:${cleanPhone}?body=${encodeURIComponent(
                            `[제주 소원사]
${m.name} 불자님, 안녕하십니까.`
                          )}`}
                          className="w-8 h-8 rounded-lg bg-sky-600 hover:bg-sky-700 text-white flex items-center justify-center active:scale-95 transition shadow-xs cursor-pointer"
                          title="문자발송"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(phone)}
                        className="w-8 h-8 rounded-lg bg-[#FAF7F0] text-[#5C4D3B] hover:bg-[#EFE9DB] flex items-center justify-center border border-[#DDD3BF] shadow-xs cursor-pointer active:scale-95 transition"
                        title="번호복사"
                      >
                        {copiedPhone === phone ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* 탭 5: 도량 공지사항 실시간 관리 */}
        {/* ============================================================== */}
        {activeTab === 'notices' && (
          <div className="space-y-3">
            {/* 상단 액션 바: 총 공지 수 및 새 공지 작성 토글 버튼 */}
            <div className="bg-white rounded-xl border border-[#DDD3BF] p-3 shadow-xs flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[#2E2214] font-serif-kr flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-[#C59B27]" />
                  <span>도량 공지사항 관리</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold">
                    {notices.length}건
                  </span>
                </h3>
                <p className="text-[10.5px] text-[#7A6F5D] mt-0.5">
                  등록 즉시 신행홈 상단 롤링 배너에 실시간으로 전파됩니다.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsNoticeFormOpen((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] text-xs font-bold shadow-xs active:scale-95 transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                {isNoticeFormOpen ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>닫기</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>새 공지 등록</span>
                  </>
                )}
              </button>
            </div>

            {/* 새 공지사항 등록 폼 (접이식) */}
            {isNoticeFormOpen && (
              <div className="bg-white rounded-2xl border-2 border-[#C59B27]/40 p-3.5 shadow-md space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-2">
                  <span className="text-xs font-bold text-[#8A6510] flex items-center gap-1">
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>새 공지사항 작성하기</span>
                  </span>
                  <span className="text-[10px] text-[#8C7D6B]">모바일 법당 실시간 노출</span>
                </div>

                <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
                  {/* 1) 공지 분류 퀵 셀렉터 */}
                  <div>
                    <label className="block text-[#524436] font-bold mb-1.5">공지 분류 선택 *</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: '법회', label: '특별법회' },
                        { id: '불사', label: '대작불사' },
                        { id: '안내', label: '도량참배' },
                        { id: '일반', label: '일반소식' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setNoticeCategory(item.id)}
                          className={`py-2 px-1 rounded-lg text-center font-bold text-xs transition cursor-pointer border ${
                            noticeCategory === item.id
                              ? 'bg-[#2E2214] text-[#F5D061] border-[#2E2214] shadow-xs'
                              : 'bg-[#FAF8F5] text-[#695B49] border-[#DDD3BF] hover:bg-[#F0ECE1]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2) 공지 제목 */}
                  <div>
                    <label className="block text-[#524436] font-bold mb-1">공지 제목 *</label>
                    <input
                      type="text"
                      required
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      placeholder="예: 12월 동지맞이 특별 팥죽 공양 및 기도 법회 안내"
                      className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] font-bold focus:border-[#C59B27] focus:outline-none"
                    />
                  </div>

                  {/* 3) 공지 상세 내용 */}
                  <div>
                    <label className="block text-[#524436] font-bold mb-1">공지 상세 내용 *</label>
                    <textarea
                      required
                      rows={5}
                      value={noticeContent}
                      onChange={(e) => setNoticeContent(e.target.value)}
                      placeholder="불자님들께 전할 상세 일정과 안내 말씀을 정성껏 적어주세요. (줄바꿈 지원)"
                      className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl p-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none font-serif-kr resize-none leading-relaxed"
                    />
                  </div>

                  {/* 등록 버튼 */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsNoticeFormOpen(false)}
                      className="flex-1 py-2.5 rounded-xl bg-[#F0ECE1] text-[#695B49] font-bold cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="flex-2 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] font-bold shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>📢 공지 즉시 등록 & 실시간 전파</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 등록된 공지사항 목록 */}
            <div className="space-y-2.5">
              {notices.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DDD3BF] p-8 text-center text-[#7A6F5D]">
                  <Megaphone className="w-8 h-8 text-[#C59B27] mx-auto mb-2 opacity-50" />
                  <p className="font-bold text-sm text-[#2E2214]">등록된 도량 공지사항이 없습니다.</p>
                  <p className="text-xs text-[#8C7D6B] mt-1">상단의 [+ 새 공지 등록] 버튼을 눌러 첫 공지를 띄워보세요.</p>
                </div>
              ) : (
                notices.map((notice, idx) => {
                  const badge = notice.badge || notice.category || '공지'
                  const isSpecial = badge.includes('특별') || badge.includes('법회')
                  const isBulsa = badge.includes('불사')

                  return (
                    <div
                      key={notice.id || idx}
                      className="bg-white rounded-xl border border-[#DDD3BF] p-3.5 shadow-xs space-y-2 transition hover:border-[#C59B27]"
                    >
                      {/* 카드 상단: 분류 배지, 등록일, 삭제 버튼 */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              isSpecial
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : isBulsa
                                ? 'bg-red-100 text-red-900 border-red-300'
                                : 'bg-sky-100 text-sky-900 border-sky-300'
                            }`}
                          >
                            {badge}
                          </span>
                          <span className="text-[11px] text-[#8C7D6B] font-mono">
                            {notice.date || '도량 공지'}
                          </span>
                          {idx === 0 && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded-md bg-[#2E2214] text-[#F5D061]">
                              롤링 1순위
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteNotice(notice.id, notice.title)}
                          className="w-7 h-7 rounded-lg bg-[#FAF8F5] hover:bg-red-50 text-[#8C7D6B] hover:text-red-600 border border-[#DDD3BF] flex items-center justify-center transition cursor-pointer active:scale-95"
                          title="공지 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 공지 제목 */}
                      <h4 className="font-serif-kr font-bold text-sm text-[#2E2214] leading-snug">
                        {notice.title}
                      </h4>

                      {/* 공지 요약/내용 미리보기 */}
                      <p className="text-xs text-[#524436] line-clamp-2 leading-relaxed bg-[#FAF8F5] p-2 rounded-lg font-serif-kr">
                        {notice.summary || notice.content}
                      </p>

                      {/* 카드 하단: 등록 순서/ID 및 미리보기 버튼 */}
                      <div className="flex items-center justify-between pt-1 border-t border-[#F5F2EA] text-[11px]">
                        <span className="text-[#8C7D6B] font-mono">
                          #{notice.id ? String(notice.id).replace('notice-', '') : idx + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() => setPreviewingNotice(notice)}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] hover:bg-[#F0ECE1] border border-[#DDD3BF] text-[#524436] font-bold flex items-center gap-1 transition cursor-pointer active:scale-95"
                        >
                          <Eye className="w-3 h-3 text-[#C59B27]" />
                          <span>미리보기</span>
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* 탭 6: 설정 (1. 무료 푸시는 1·2·3등급 공통 / 2. 유료 SMS & 3. 공덕 정책은 1등급 전용) */}
        {/* ============================================================== */}
        {activeTab === 'merit_policy' && myAdminLevel >= 1 && myAdminLevel <= 3 && (
          <div className="space-y-3">
            {/* 신규회원 가입 단문(SMS) 및 무료 웹 푸시 알림 설정 */}
            <NewMemberNotifySettingsCard
              supabase={supabase}
              templeId="sowonsa"
              theme="light"
              currentUser={currentUser}
              showToast={showToast}
            />

            {/* 3. 공덕 단가 · 한도 설정 통합 카드 (1등급 최고 관리자 전용) */}
            {myAdminLevel === 1 && (
            <div className="bg-white rounded-xl border border-[#DDD3BF] border-l-4 border-l-[#7A6F5D] p-3.5 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#EFE9DC]">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#7A6F5D] text-white text-[11px] font-extrabold">
                      3. 공덕 정책
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#2E2214] font-serif-kr flex items-center gap-1">
                      <SlidersHorizontal className="w-4 h-4 text-[#C59B27]" />
                      <span>공덕 단가 · 한도 설정</span>
                    </h3>
                  </div>
                  <p className="text-xs text-[#7A6F5D] mt-1 leading-relaxed">
                    즉시 적용 또는 특정 날짜·시간 예약 변경이 가능하며 모든 변경 이력이 보관됩니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadMeritPolicyData}
                  disabled={policyLoading}
                  className="p-2 rounded-lg bg-[#FAF8F5] hover:bg-[#F0ECE1] border border-[#DDD3BF] text-[#524436] cursor-pointer active:scale-95 transition shrink-0"
                  title="새로고침"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${policyLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {/* 단가 & 한도 입력 폼 */}
              <form onSubmit={handleSaveMeritPolicy} className="space-y-3">
              <div className="space-y-2">
                {/* 2열 컬럼 헤더: 왼쪽 항목 단가 / 오른쪽 한도 */}
                <div className="grid grid-cols-12 gap-2 px-1 text-xs font-extrabold text-[#8C7A68]">
                  <div className="col-span-7">신행 항목 (1회 공덕)</div>
                  <div className="col-span-5 text-right">한도 설정</div>
                </div>

                {/* 1) 소원등 켜기 */}
                <div className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                  <div className="col-span-7 flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">🪔</span>
                    <span className="text-sm font-bold text-[#2E2214] truncate">소원등 켜기</span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={policyForm.lantern_points}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, lantern_points: e.target.value }))}
                      className="ml-auto w-20 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                  </div>
                  <div className="col-span-5 flex justify-end">
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#EFE9DC] text-[#6B5D4D] text-xs font-bold">
                      1일 1회 고정
                    </span>
                  </div>
                </div>

                {/* 2) 대웅전 참배 */}
                <div className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                  <div className="col-span-7 flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">🏛️</span>
                    <span className="text-sm font-bold text-[#2E2214] truncate">대웅전 참배</span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={policyForm.sanctuary_points}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, sanctuary_points: e.target.value }))}
                      className="ml-auto w-20 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                  </div>
                  <div className="col-span-5 flex justify-end">
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#EFE9DC] text-[#6B5D4D] text-xs font-bold">
                      1일 1회 고정
                    </span>
                  </div>
                </div>

                {/* 3) 한줄 사경 */}
                <div className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                  <div className="col-span-7 flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">✍️</span>
                    <span className="text-sm font-bold text-[#2E2214] truncate">한줄 사경</span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={policyForm.sutra_points}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, sutra_points: e.target.value }))}
                      className="ml-auto w-20 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                  </div>
                  <div className="col-span-5 flex justify-end">
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#EFE9DC] text-[#6B5D4D] text-xs font-bold">
                      1일 1회 고정
                    </span>
                  </div>
                </div>

                {/* 4) 인연 전달 (단가 + 일일 횟수 한도 설정) */}
                <div className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                  <div className="col-span-7 flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">🤝</span>
                    <span className="text-sm font-bold text-[#2E2214] truncate">인연 전달</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={policyForm.inyeon_giver_points}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, inyeon_giver_points: e.target.value }))}
                      className="ml-auto w-20 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                  </div>
                  <div className="col-span-5 flex items-center justify-end gap-1.5">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={policyForm.inyeon_daily_max_count}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, inyeon_daily_max_count: e.target.value }))}
                      className="w-16 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                    <span className="text-xs font-bold text-[#524436] shrink-0">회/일</span>
                  </div>
                </div>

                {/* 5) 신규회원 공덕 */}
                <div className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                  <div className="col-span-7 flex items-center gap-2 min-w-0">
                    <span className="text-base shrink-0">🌸</span>
                    <span className="text-sm font-bold text-[#2E2214] truncate">신규회원</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={policyForm.inyeon_receiver_points}
                      onChange={(e) => setPolicyForm((p) => ({ ...p, inyeon_receiver_points: e.target.value }))}
                      className="ml-auto w-20 px-2 py-1.5 rounded-lg border border-[#D4CBB8] bg-white text-base font-bold text-right text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                    />
                  </div>
                  <div className="col-span-5 flex justify-end">
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#EFE9DC] text-[#6B5D4D] text-xs font-bold">
                      가입 1회 고정
                    </span>
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-[#524436]">🎁 공덕 사용처 안내 문구</span>
                <textarea
                  rows={2}
                  value={policyForm.usage_notice}
                  onChange={(e) => setPolicyForm((p) => ({ ...p, usage_notice: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D4CBB8] bg-[#FAF8F5] text-sm text-[#1E1914] focus:outline-none focus:border-[#C59B27]"
                  placeholder="예: 제주 소원사 종무소에서 100일 특별기도, 생전예수재, 조상영구위패 불사 참여에 정성껏 차감하여 사용하실 수 있습니다."
                />
              </label>

              {/* 적용 시점 선택 */}
              <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5DEC9] space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#524436]">적용 시점:</span>
                  <button
                    type="button"
                    onClick={() => setPolicyForm((p) => ({ ...p, applyMode: 'now' }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      policyForm.applyMode === 'now'
                        ? 'bg-[#2E2214] text-[#F5D061]'
                        : 'bg-white border border-[#D4CBB8] text-[#524436]'
                    }`}
                  >
                    즉시 적용
                  </button>
                  <button
                    type="button"
                    onClick={() => setPolicyForm((p) => ({ ...p, applyMode: 'scheduled' }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                      policyForm.applyMode === 'scheduled'
                        ? 'bg-[#2E2214] text-[#F5D061]'
                        : 'bg-white border border-[#D4CBB8] text-[#524436]'
                    }`}
                  >
                    예약 적용 (날짜·시간 지정)
                  </button>
                </div>

                {policyForm.applyMode === 'scheduled' && (
                  <input
                    type="datetime-local"
                    value={policyForm.scheduledAt}
                    onChange={(e) => setPolicyForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-[#D4CBB8] bg-white text-sm font-semibold text-[#1E1914]"
                  />
                )}

                <input
                  type="text"
                  value={policyForm.note}
                  onChange={(e) => setPolicyForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="변경 사유 메모 (예: 2026년 12월 종무소 회의 결정 반영)"
                  className="w-full px-3 py-2 rounded-lg border border-[#D4CBB8] bg-white text-sm text-[#1E1914]"
                />
              </div>

              <button
                type="submit"
                disabled={policySaving}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] text-sm sm:text-base font-black shadow-xs active:scale-[0.99] transition cursor-pointer disabled:opacity-50"
              >
                {policySaving
                  ? '저장 중...'
                  : policyForm.applyMode === 'scheduled'
                    ? '⏰ 예약 공덕 정책 등록하기'
                    : '💾 공덕 정책 즉시 저장 및 반영'}
              </button>
            </form>

              {/* 변경 이력 타임라인 */}
              <div className="pt-3 border-t border-[#EFE9DC] space-y-2">
                <div className="text-sm font-bold text-[#2E2214] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#C59B27]" />
                  <span>공덕 정책 변경 이력 ({policyHistory.length}건)</span>
                </div>

                {policyHistory.length === 0 ? (
                  <div className="text-xs text-[#8C7A68] py-3 text-center">
                    불러온 정책 이력이 없습니다.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(() => {
                      const nowMs = Date.now()
                      let activeFound = false
                      return policyHistory.map((row) => {
                        const effMs = new Date(row.effective_from).getTime()
                        const isFuture = effMs > nowMs
                        let badge = '과거 이력'
                        let badgeCls = 'bg-stone-100 text-stone-600 border-stone-200'
                        if (isFuture) {
                          badge = '예약 대기'
                          badgeCls = 'bg-sky-50 text-sky-700 border-sky-200'
                        } else if (!activeFound) {
                          activeFound = true
                          badge = '현재 적용 중'
                          badgeCls = 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }
                        const effText = new Date(row.effective_from).toLocaleString('ko-KR', {
                          timeZone: 'Asia/Seoul',
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                        return (
                          <div
                            key={row.id}
                            className="p-2.5 rounded-lg border border-[#EAE2D0] bg-[#FCFBF8] text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${badgeCls}`}>
                                  {badge}
                                </span>
                                <span className="font-mono text-[#524436] font-semibold">{effText}</span>
                              </div>
                              {isFuture && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelScheduledPolicy(row.id)}
                                  className="px-2 py-0.5 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-bold cursor-pointer"
                                >
                                  예약 취소
                                </button>
                              )}
                            </div>
                            <div className="text-[#1E1914] font-semibold">
                              소원등 {Number(row.lantern_points).toLocaleString()} · 참배 {Number(row.sanctuary_points).toLocaleString()} · 사경 {Number(row.sutra_points).toLocaleString()} · 인연 {Number(row.inyeon_giver_points).toLocaleString()}(일 {row.inyeon_daily_max_count}회) · 신규 {Number(row.inyeon_receiver_points).toLocaleString()}
                            </div>
                            {row.note && (
                              <div className="text-[#7A6F5D]">사유: {row.note}</div>
                            )}
                          </div>
                        )
                      })
                    })()}
                  </div>
                )}
              </div>
            </div>
            )}
          </div>
        )}
      </main>

      {/* 5. 신도 정보 상세 및 수정 바텀시트 모달 */}
      {editingMember && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full sm:max-w-md bg-white border-t sm:border border-[#E5DCB9] rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* 상단 헤더 */}
            <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
              <div>
                <h3 className="text-sm font-serif-kr font-bold text-[#2E2214] flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-[#C59B27]" />
                  신도 정보 상세 및 수정
                </h3>
                <p className="text-[10.5px] text-[#8C7D6B] mt-0.5 font-mono">
                  신도코드 #{editingMember.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="text-[#7A6B58] hover:text-[#2E2214] p-1 cursor-pointer"
                title="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 신도 기본 활동 현황 카드 */}
            <div className="grid grid-cols-2 gap-2 bg-[#FAF8F5] p-2.5 rounded-xl border border-[#EDE7D9] text-xs">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-600" />
                <span className="text-[#695B49]">인연신도:</span>
                <span className="font-bold text-[#2E2214]">{Number(editingMember.believers_count || 0)}명</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[#695B49]">정진공덕:</span>
                <span className="font-bold text-[#2E2214]">{Number(editingMember.merit_count || 0).toLocaleString()} 공덕</span>
              </div>
            </div>

            {/* 수정 입력 폼 */}
            <form onSubmit={handleSaveMemberEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#524436] font-bold mb-1">성함 (실명) *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="성함"
                    className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[#524436] font-bold mb-1">법명 (수계명)</label>
                  <input
                    type="text"
                    value={editDharmaName}
                    onChange={(e) => setEditDharmaName(e.target.value)}
                    placeholder="예: 보현행, 혜인"
                    className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#8A6510] focus:border-[#C59B27] focus:outline-none font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">
                  화면 표시 직책 <span className="text-[10px] font-normal text-[#8C7D6B]">(비우면 일반 ‘불자님’ 표시)</span>
                </label>
                <input
                  type="text"
                  value={editDisplayTitle}
                  onChange={(e) => setEditDisplayTitle(e.target.value)}
                  placeholder="예: 창건주 · 신도회장, 종무소 사무장 (일반 신도는 비움)"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
                <p className="text-[10px] text-[#8C7D6B] mt-1">
                  미리보기:{' '}
                  <span className="font-bold text-[#2E2214]">
                    {formatMemberDisplay(
                      { name: editName || '홍길동', dharma_name: editDharmaName, display_title: editDisplayTitle },
                      { withHonorific: true }
                    )}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#524436] font-bold mb-1">성별 (축원 호칭)</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                  >
                    <option value="">미지정</option>
                    <option value="건명">건명 (남)</option>
                    <option value="곤명">곤명 (여)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#524436] font-bold mb-1">신도 등급</label>
                  <select
                    value={editBelieverGrade}
                    onChange={(e) => setEditBelieverGrade(e.target.value)}
                    className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                  >
                    <option value="일반">일반</option>
                    <option value="정진신도">정진신도</option>
                    <option value="인등봉안">인등봉안</option>
                    <option value="위패봉안">위패봉안</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
              </div>

              {/* 관리자 권한 등급 (1등급 최고 관리자만 변경 가능) */}
              <div className="p-2.5 rounded-xl bg-[#FAF6EC] border border-[#E5D399] space-y-1.5">
                <label className="block text-[#524436] font-bold">
                  관리자 권한 등급 <span className="text-[10px] font-normal text-[#8A6510]">(직책과 무관 · 기능 접근 권한만 제어)</span>
                </label>
                {isSuperAdmin(currentUser) ? (
                  <select
                    value={editAdminLevel}
                    onChange={(e) => setEditAdminLevel(Number(e.target.value))}
                    className="w-full bg-white border border-[#C59B27] rounded-xl px-3 py-2 text-[#2E2214] font-bold focus:outline-none"
                  >
                    <option value={0}>{ADMIN_LEVEL_LABELS[0]}</option>
                    <option value={3}>{ADMIN_LEVEL_LABELS[3]}</option>
                    <option value={2}>{ADMIN_LEVEL_LABELS[2]}</option>
                    <option value={1}>{ADMIN_LEVEL_LABELS[1]}</option>
                  </select>
                ) : (
                  <div className="px-3 py-2 rounded-xl bg-white/70 border border-[#E5DCB9] text-[#524436] font-bold flex items-center justify-between">
                    <span>{ADMIN_LEVEL_LABELS[editAdminLevel] || ADMIN_LEVEL_LABELS[0]}</span>
                    <span className="text-[10px] text-[#8C7D6B] font-normal">1등급만 변경 가능</span>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF8F5] border border-[#DDD3BF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAlimtalkOptIn}
                  onChange={(e) => setEditAlimtalkOptIn(e.target.checked)}
                  className="w-4 h-4 accent-[#C59B27] rounded cursor-pointer"
                />
                <span className="font-bold text-[#2E2214]">카카오 알림톡 수신 동의</span>
                <span className="text-[10px] text-[#8C7D6B] ml-auto">해제 시 회향 알림톡 제외</span>
              </label>

              <div>
                <label className="block text-[#524436] font-bold mb-1">연락처 (휴대전화) *</label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="010-0000-0000"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">거주지 주소</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="예: 서귀포시 남원읍 태흥리..."
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">가족/신행 메모 (일반)</label>
                <textarea
                  rows={2}
                  value={editMemo}
                  onChange={(e) => setEditMemo(e.target.value)}
                  placeholder="예: 자녀 수능 백일기도 중, 초파일 인등 신청 희망 등"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl p-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none font-serif-kr resize-none"
                />
              </div>

              <div>
                <label className="block text-[#8A6510] font-bold mb-1">종무소 내부 비공개 메모 (신도 미노출)</label>
                <textarea
                  rows={2}
                  value={editAdminMemo}
                  onChange={(e) => setEditAdminMemo(e.target.value)}
                  placeholder="종무소 내부 상담 기록 및 특이사항 (신도 화면에 절대 노출되지 않음)"
                  className="w-full bg-[#FFFDF7] border border-[#E5D399] rounded-xl p-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none font-serif-kr resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F0ECE1] text-[#695B49] font-bold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSavingMember}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] font-bold shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingMember ? '저장 중...' : '수정사항 저장'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. 현장 신규 신도 간편 등록 바텀시트 모달 */}
      {isRegisterOpen && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full sm:max-w-md bg-white border-t sm:border border-[#E5DCB9] rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F0EBE1] pb-3">
              <h3 className="text-sm font-serif-kr font-bold text-[#2E2214] flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#C59B27]" />
                현장 신규 신도 간편 등록
              </h3>
              <button
                type="button"
                onClick={() => setIsRegisterOpen(false)}
                className="text-[#7A6B58] hover:text-[#2E2214] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterNewBeliever} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#524436] font-bold mb-1">성함 (실명) *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 홍길동"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">법명 (선택)</label>
                <input
                  type="text"
                  value={newDharmaName}
                  onChange={(e) => setNewDharmaName(e.target.value)}
                  placeholder="예: 보현행"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">연락처 *</label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="010-0000-0000"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#524436] font-bold mb-1">메모 (가족관계, 희망기도 등)</label>
                <input
                  type="text"
                  value={newMemo}
                  onChange={(e) => setNewMemo(e.target.value)}
                  placeholder="예: 도량 현장 방문 신도, 자녀 시험 기도 희망"
                  className="w-full bg-[#FAF8F5] border border-[#DDD3BF] rounded-xl px-3 py-2.5 text-[#2E2214] focus:border-[#C59B27] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F0ECE1] text-[#695B49] font-bold cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] font-bold shadow-md active:scale-95 transition cursor-pointer"
                >
                  등록 완료
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. 공지사항 모바일 미리보기 모달 (신도가 보게 되는 한지 카드 스타일 완벽 재현) */}
      {previewingNotice && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full sm:max-w-md bg-[#FAF8F5] border-t-2 sm:border-2 border-[#C59B27]/60 rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8DFD1] pb-3">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#C59B27] text-white">
                {previewingNotice.badge || previewingNotice.category}
              </span>
              <button
                type="button"
                onClick={() => setPreviewingNotice(null)}
                className="text-[#7A6B58] hover:text-[#2E2214] p-1 cursor-pointer"
                title="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-[11px] text-[#8C7D6B] font-mono mb-1">{previewingNotice.date}</p>
              <h3 className="font-serif-kr font-bold text-base text-[#2E2214] leading-snug">
                {previewingNotice.title}
              </h3>
            </div>

            <div className="text-xs text-[#3E342B] font-serif-kr leading-relaxed whitespace-pre-wrap bg-white p-3.5 rounded-xl border border-[#E8DFD1]">
              {previewingNotice.content}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setPreviewingNotice(null)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A] font-bold shadow-md cursor-pointer transition active:scale-95"
              >
                미리보기 닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 공덕 정책 저장 전 확인 모달 (변경사항 유무 안내 및 실수 방지) */}
      {policyConfirmModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget && !policySaving) setPolicyConfirmModal(null)
          }}
        >
          <div className="w-full max-w-sm bg-[#FAF7F0] border-2 border-[#C59B27] rounded-2xl p-5 shadow-2xl space-y-3.5 text-[#2E2214]">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E5DCC9]">
              <h3 className="font-serif-kr font-bold text-sm sm:text-base text-[#1E160D]">
                {policyConfirmModal.hasChanges
                  ? '💾 공덕 정책 변경 사항 확인'
                  : '⚠️ 변경된 공덕 정책이 없습니다'}
              </h3>
              <button
                type="button"
                disabled={policySaving}
                onClick={() => setPolicyConfirmModal(null)}
                className="text-[#7A6B58] hover:text-[#2E2214] p-0.5 cursor-pointer disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {policyConfirmModal.hasChanges ? (
              <div className="space-y-2 text-xs">
                <p className="text-[#524436] leading-relaxed">
                  아래 변경 내용을 저장하고 정책 이력에 반영하시겠습니까?
                </p>
                <div className="bg-white border border-[#DDD3BF] rounded-xl p-3 space-y-1.5 max-h-44 overflow-y-auto">
                  {policyConfirmModal.changes.map((diff, idx) => (
                    <div key={idx} className="text-[11.5px] font-bold text-[#2E2214] flex items-start gap-1.5">
                      <span className="text-[#C59B27] shrink-0">•</span>
                      <span>{diff}</span>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-[#7A6B58] bg-[#F2ECE0] rounded-lg px-2.5 py-2 space-y-0.5">
                  <div>
                    • 적용 방식:{' '}
                    <strong className="text-[#2E2214]">
                      {policyConfirmModal.applyMode === 'scheduled'
                        ? `예약 적용 (${policyConfirmModal.scheduledAt.replace('T', ' ')})`
                        : '즉시 적용'}
                    </strong>
                  </div>
                  <div>• 변경 사유: {policyConfirmModal.note}</div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 leading-relaxed font-medium">
                  현재 적용 중인 공덕 단가·한도·안내 문구와 완전히 동일합니다.
                  <br />
                  변경 없이 저장하면 동일한 내용의 변경 이력이 중복 추가됩니다.
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={policySaving}
                onClick={() => setPolicyConfirmModal(null)}
                className="py-2.5 rounded-xl bg-white hover:bg-[#F2ECE0] border border-[#D4CBB8] text-[#524436] text-xs font-bold cursor-pointer transition disabled:opacity-50"
              >
                취소 (돌아가기)
              </button>
              <button
                type="button"
                disabled={policySaving}
                onClick={executeSaveMeritPolicy}
                className={`py-2.5 rounded-xl text-xs font-black cursor-pointer transition shadow-xs disabled:opacity-50 ${
                  policyConfirmModal.hasChanges
                    ? 'bg-gradient-to-r from-[#D4A024] to-[#C59B27] hover:brightness-105 text-[#1C140A]'
                    : 'bg-[#524436] hover:bg-[#3E3226] text-white'
                }`}
              >
                {policySaving
                  ? '저장 중...'
                  : policyConfirmModal.hasChanges
                    ? '확인 후 저장·반영'
                    : '그래도 이력 저장'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 오늘 대웅전 사시예불 축원 명부 A4 격식 출력 모달 (표지 + 명부) */}
      <TodayChugwonPrintModal
        isOpen={isChugwonPrintOpen}
        onClose={() => setIsChugwonPrintOpen(false)}
        todayLanterns={printableLanterns}
        members={members}
      />
    </div>
  )
}
