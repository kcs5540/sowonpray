import React, { useState, useEffect, useCallback } from 'react'
import { BellRing, Plus, X, Save, RefreshCw, Smartphone } from 'lucide-react'
import { getAdminLevel } from '../../lib/memberDisplay'

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BBg7It4T_RIoCuSEazs_7D6QLW4Ye56dBkZCftiKYi_OAi3WUN3DeuK1vVBxidxWhF37yMAKiMMaiy0B8gKvLrE'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function formatKoreanPhone(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '')
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return digits.startsWith('02')
      ? `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`
      : `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  }
  if (digits.length === 9 && digits.startsWith('02')) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`
  }
  return digits
}

function parsePhoneList(rawStr) {
  return Array.from(
    new Set(
      String(rawStr || '')
        .split(',')
        .map((p) => formatKoreanPhone(p))
        .filter((p) => p.replace(/[^0-9]/g, '').length >= 9)
    )
  )
}

/**
 * 신규회원 온라인 가입 시 단문(SMS) 알림 수신 번호 목록 관리 카드
 * - Supabase temples 테이블의 new_member_notify_phones, new_member_notify_enabled와 연동
 * - theme: 'light' (MobileAdminView) | 'dark' (DeskERPView)
 */
export default function NewMemberNotifySettingsCard({
  supabase,
  templeId = 'sowonsa',
  theme = 'light',
  currentUser = null,
  showToast = () => {},
}) {
  const canManageSms = getAdminLevel(currentUser) === 1
  const [phones, setPhones] = useState(['010-4912-1083'])
  const [enabled, setEnabled] = useState(true)
  const [phoneInput, setPhoneInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [schemaMissing, setSchemaMissing] = useState(false)
  const [pushSupported, setPushSupported] = useState(false)
  const [memberPushOn, setMemberPushOn] = useState(false)
  const [lanternPushOn, setLanternPushOn] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [memberPushCount, setMemberPushCount] = useState(0)
  const [lanternPushCount, setLanternPushCount] = useState(0)
  const [memberSubscribers, setMemberSubscribers] = useState([])
  const [lanternSubscribers, setLanternSubscribers] = useState([])

  const getDeviceLabel = (ua) => {
    const s = String(ua || '')
    if (s.includes('iPhone') || s.includes('iPad')) return 'iPhone'
    if (s.includes('Android')) return 'Android'
    if (s.includes('Windows')) return 'PC'
    if (s.includes('Mac')) return 'Mac'
    return '기기'
  }

  const encodeUserAgentFlags = (mOn, lOn) => {
    const baseUa = String(navigator.userAgent || '').replace(/\|push_m=[01],push_l=[01]/g, '').slice(0, 150)
    return `${baseUa}|push_m=${mOn ? 1 : 0},push_l=${lOn ? 1 : 0}`
  }

  const checkPushStatus = useCallback(async () => {
    const supported =
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    setPushSupported(supported)

    let currentEndpoint = ''
    if (supported) {
      try {
        const reg = await navigator.serviceWorker.getRegistration()
        if (reg) {
          const sub = await reg.pushManager.getSubscription()
          currentEndpoint = sub?.endpoint || ''
        }
      } catch (e) {}
    }

    if (supabase) {
      try {
        const { data: rows } = await supabase
          .from('admin_push_subscriptions')
          .select('endpoint, user_agent, member_name, member_code')
          .eq('temple_id', templeId)

        const list = Array.isArray(rows) ? rows : []
        const mList = list.filter((r) => !String(r.user_agent || '').includes('push_m=0'))
        const lList = list.filter((r) => !String(r.user_agent || '').includes('push_l=0'))
        setMemberPushCount(mList.length)
        setLanternPushCount(lList.length)
        setMemberSubscribers(
          mList.map((r) => ({
            name: r.member_name || '관리자',
            device: getDeviceLabel(r.user_agent),
          }))
        )
        setLanternSubscribers(
          lList.map((r) => ({
            name: r.member_name || '관리자',
            device: getDeviceLabel(r.user_agent),
          }))
        )

        if (currentEndpoint) {
          const mine = list.find((r) => r.endpoint === currentEndpoint)
          if (mine) {
            const ua = String(mine.user_agent || '')
            setMemberPushOn(!ua.includes('push_m=0'))
            setLanternPushOn(!ua.includes('push_l=0'))
          } else {
            setMemberPushOn(false)
            setLanternPushOn(false)
          }
        } else {
          setMemberPushOn(false)
          setLanternPushOn(false)
        }
      } catch (e) {}
    }
  }, [supabase, templeId])

  useEffect(() => {
    checkPushStatus()
  }, [checkPushStatus])

  const handleTogglePushType = async (targetType) => {
    if (!pushSupported) {
      showToast('이 브라우저에서는 웹 푸시가 지원되지 않습니다. (아이폰은 Safari 공유 → 홈 화면에 추가 후 이용)')
      return
    }
    if (!supabase) {
      showToast('DB 연결을 확인할 수 없습니다.')
      return
    }

    const nextMember = targetType === 'member' ? !memberPushOn : memberPushOn
    const nextLantern = targetType === 'lantern' ? !lanternPushOn : lanternPushOn
    const label = targetType === 'member' ? '신규회원' : '소원등 접수'

    setPushBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      let sub = await reg.pushManager.getSubscription()

      if (!nextMember && !nextLantern) {
        if (sub) {
          const endpoint = sub.endpoint
          await sub.unsubscribe()
          await supabase.from('admin_push_subscriptions').delete().eq('endpoint', endpoint)
        }
        setMemberPushOn(false)
        setLanternPushOn(false)
        await checkPushStatus()
        showToast(`🔕 이 기기의 ${label} 푸시 알림이 해제되었습니다.`)
        return
      }

      if (!sub) {
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          showToast('브라우저 알림 권한이 차단되어 있습니다. 주소창 왼쪽 자물쇠에서 알림을 허용해 주세요.')
          return
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        })
      }

      const json = sub.toJSON()
      const { error } = await supabase.from('admin_push_subscriptions').upsert(
        [
          {
            temple_id: templeId,
            member_code: currentUser?.code || null,
            member_name: currentUser?.name || '관리자',
            endpoint: json.endpoint,
            p256dh: json.keys?.p256dh || '',
            auth: json.keys?.auth || '',
            user_agent: encodeUserAgentFlags(nextMember, nextLantern),
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'endpoint' }
      )

      if (error) {
        showToast('푸시 저장 실패: Supabase에 supabase_upgrade_push_subscriptions.sql을 먼저 실행해 주세요.')
        return
      }

      setMemberPushOn(nextMember)
      setLanternPushOn(nextLantern)
      await checkPushStatus()
      const turnedOn = targetType === 'member' ? nextMember : nextLantern
      showToast(
        turnedOn
          ? `🔔 이 기기의 [${label}] 무료 웹 푸시 알림이 켜졌습니다!`
          : `🔕 이 기기의 [${label}] 푸시 알림만 꺼졌습니다.`
      )
    } catch (err) {
      showToast(`푸시 설정 중 오류: ${err?.message || '브라우저 권한을 확인해 주세요.'}`)
    } finally {
      setPushBusy(false)
    }
  }

  const handleTestWebPush = async () => {
    if (!pushSupported || !memberPushOn) {
      showToast('먼저 1번 신규회원 푸시를 ON으로 켜주세요.')
      return
    }
    setPushBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (!sub?.endpoint) {
        showToast('푸시 구독 정보를 찾을 수 없습니다. 푸시를 껐다가 다시 켜주세요.')
        return
      }
      const res = await fetch('/api/webhook-new-member', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_push', endpoint: sub.endpoint }),
      })
      const data = await res.json().catch(() => ({}))
      if (data?.ok) {
        showToast('🔔 테스트 푸시를 발송했습니다! 1-3초 내 알림이 오는지 확인하세요.')
      } else {
        showToast(`⚠️ 푸시 발송 실패: ${data?.error || '서버 설정을 확인해 주세요.'}`)
      }
    } catch (err) {
      showToast(`⚠️ 테스트 오류: ${err?.message || '요청 실패'}`)
    } finally {
      setPushBusy(false)
    }
  }

  const handleTestLanternPush = async () => {
    if (!pushSupported || !lanternPushOn) {
      showToast('먼저 2번 소원등 접수 푸시를 ON으로 켜주세요.')
      return
    }
    setPushBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (!sub?.endpoint) {
        showToast('푸시 구독 정보를 찾을 수 없습니다. 푸시를 껐다가 다시 켜주세요.')
        return
      }
      const res = await fetch('/api/webhook-new-member', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_lantern_push', endpoint: sub.endpoint }),
      })
      const data = await res.json().catch(() => ({}))
      if (data?.ok) {
        showToast('🕯️ 소원등 테스트 푸시를 발송했습니다! 1-3초 내 알림이 오는지 확인하세요.')
      } else {
        showToast(`⚠️ 푸시 발송 실패: ${data?.error || '서버 설정을 확인해 주세요.'}`)
      }
    } catch (err) {
      showToast(`⚠️ 테스트 오류: ${err?.message || '요청 실패'}`)
    } finally {
      setPushBusy(false)
    }
  }

  const loadSettings = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('temples')
        .select('id, new_member_notify_phones, new_member_notify_enabled, mobile_phone')
        .eq('id', templeId)
        .maybeSingle()

      if (error) {
        if (String(error.message || '').includes('new_member_notify')) {
          setSchemaMissing(true)
        }
        return
      }
      setSchemaMissing(false)
      if (data) {
        const list = parsePhoneList(data.new_member_notify_phones || data.mobile_phone || '010-4912-1083')
        setPhones(list.length > 0 ? list : ['010-4912-1083'])
        setEnabled(data.new_member_notify_enabled !== false)
      }
    } finally {
      setLoading(false)
    }
  }, [supabase, templeId])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const persistToDb = async (nextPhones, nextEnabled, successMsg) => {
    if (!canManageSms) {
      showToast('⚠️ 유료 SMS 설정은 1등급 최고 관리자만 변경할 수 있습니다.')
      return false
    }
    if (!supabase) {
      showToast('DB 연결을 확인할 수 없습니다.')
      return false
    }
    setSaving(true)
    try {
      const { error } = await supabase
        .from('temples')
        .update({
          new_member_notify_phones: nextPhones.join(','),
          new_member_notify_enabled: nextEnabled,
        })
        .eq('id', templeId)

      if (error) {
        if (String(error.message || '').includes('new_member_notify')) {
          setSchemaMissing(true)
          showToast('Supabase SQL(supabase_upgrade_notify_phones.sql) 실행 후 저장 가능합니다.')
        } else {
          showToast(`저장 실패: ${error.message}`)
        }
        return false
      }
      setSchemaMissing(false)
      if (successMsg) showToast(successMsg)
      return true
    } finally {
      setSaving(false)
    }
  }

  const handleAddPhone = async () => {
    const formatted = formatKoreanPhone(phoneInput)
    const digits = formatted.replace(/[^0-9]/g, '')
    if (digits.length < 9 || digits.length > 11) {
      showToast('올바른 휴대폰/전화번호를 입력해 주세요. (예: 010-1234-5678)')
      return
    }
    if (phones.includes(formatted)) {
      showToast('이미 등록된 번호입니다.')
      setPhoneInput('')
      return
    }
    const nextPhones = [...phones, formatted]
    setPhones(nextPhones)
    setPhoneInput('')
    await persistToDb(nextPhones, enabled, `✅ 수신 번호 [${formatted}] 추가 및 저장 완료`)
  }

  const handleRemovePhone = async (targetPhone) => {
    const nextPhones = phones.filter((p) => p !== targetPhone)
    setPhones(nextPhones)
    await persistToDb(nextPhones, enabled, `🗑️ 수신 번호 [${targetPhone}] 삭제 완료`)
  }

  const handleToggleEnabled = async () => {
    const nextEnabled = !enabled
    setEnabled(nextEnabled)
    await persistToDb(
      phones,
      nextEnabled,
      nextEnabled ? '🔔 신규회원 단문 알림이 켜졌습니다.' : '🔕 신규회원 단문 알림이 꺼졌습니다.'
    )
  }

  const isDark = theme === 'dark'

  return (
    <div className="space-y-3">
      {/* 1. 소원등 접수 무료 웹 푸시 알림 카드 */}
      <div
        className={`rounded-xl border p-3.5 shadow-xs ${
          isDark
            ? 'bg-amber-950/25 border-amber-500/35'
            : 'bg-white border-amber-200 border-l-4 border-l-amber-600'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[11px] font-extrabold">
                1. 무료 푸시
              </span>
              <h4
                className={`text-sm sm:text-base font-bold flex items-center gap-1 ${
                  isDark ? 'text-amber-300' : 'text-[#1E1914] font-serif-kr'
                }`}
              >
                <span>🕯️ 소원등 접수 무료 웹 푸시 알림</span>
              </h4>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isDark ? 'bg-amber-900/60 text-amber-200' : 'bg-amber-50 text-amber-800'
                }`}
              >
                등록 {lanternPushCount}대
              </span>
            </div>
            <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-amber-200/80' : 'text-[#6E655C]'}`}>
              불자님이 온라인 소원등을 접수하면 즉시 알림이 옵니다. (신규회원 알림과 별도로 ON/OFF 설정 가능)
            </p>
            {canManageSms && lanternSubscribers.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {lanternSubscribers.map((sub, i) => (
                  <span
                    key={`${sub.name}-${sub.device}-${i}`}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      isDark ? 'bg-amber-900/50 text-amber-200' : 'bg-[#FAF6EE] text-[#6E5636] border border-[#E6DAC0]'
                    }`}
                  >
                    {sub.name} ({sub.device})
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {lanternPushOn && (
              <button
                type="button"
                onClick={handleTestLanternPush}
                disabled={pushBusy}
                className="px-2.5 py-1.5 rounded-full text-xs font-bold bg-[#FAF6EE] hover:bg-[#EFE7D6] text-[#524436] border border-[#D4CBB8] transition cursor-pointer shrink-0"
              >
                테스트
              </button>
            )}
            <button
              type="button"
              onClick={() => handleTogglePushType('lantern')}
              disabled={pushBusy}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                lanternPushOn
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : isDark
                    ? 'bg-white/10 text-[#A69B8D] hover:bg-white/20'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
              }`}
            >
              {pushBusy ? '처리중' : lanternPushOn ? '푸시 ON' : '푸시 OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. 신규회원 무료 웹 푸시 알림 카드 */}
      <div
        className={`rounded-xl border p-3.5 shadow-xs ${
          isDark
            ? 'bg-emerald-950/30 border-emerald-500/35'
            : 'bg-white border-emerald-200 border-l-4 border-l-emerald-600'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-extrabold">
                2. 무료 푸시
              </span>
              <h4
                className={`text-sm sm:text-base font-bold flex items-center gap-1 ${
                  isDark ? 'text-emerald-300' : 'text-[#1E1914] font-serif-kr'
                }`}
              >
                <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>신규회원 무료 웹 푸시 알림</span>
              </h4>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isDark ? 'bg-emerald-900/60 text-emerald-200' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                등록 {memberPushCount}대
              </span>
            </div>
            <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-emerald-200/80' : 'text-[#6E655C]'}`}>
              통신비 0원 · 앱을 꺼두어도 카톡처럼 즉시 알림이 옵니다. (아이폰은 Safari 홈 화면 추가 후 허용)
            </p>
            {canManageSms && memberSubscribers.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {memberSubscribers.map((sub, i) => (
                  <span
                    key={`${sub.name}-${sub.device}-${i}`}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                      isDark ? 'bg-emerald-900/50 text-emerald-200' : 'bg-emerald-50/80 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {sub.name} ({sub.device})
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {memberPushOn && (
              <button
                type="button"
                onClick={handleTestWebPush}
                disabled={pushBusy}
                className="px-2.5 py-1.5 rounded-full text-xs font-bold bg-[#FAF6EE] hover:bg-[#EFE7D6] text-[#524436] border border-[#D4CBB8] transition cursor-pointer shrink-0"
              >
                테스트
              </button>
            )}
            <button
              type="button"
              onClick={() => handleTogglePushType('member')}
              disabled={pushBusy}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                memberPushOn
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : isDark
                    ? 'bg-white/10 text-[#A69B8D] hover:bg-white/20'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
              }`}
            >
              {pushBusy ? '처리중' : memberPushOn ? '푸시 ON' : '푸시 OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. 단문(SMS) 문자 알림 카드 (1등급 최고 관리자 전용) */}
      {canManageSms && (
      <div
        className={
          isDark
            ? 'p-3.5 rounded-2xl bg-black/35 border border-[#C59B27]/30 space-y-3'
            : 'bg-white rounded-xl border border-[#DDD3BF] border-l-4 border-l-[#C59B27] p-3.5 shadow-xs space-y-3'
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-[#C59B27] text-white text-[11px] font-extrabold">
                3. 유료 SMS
              </span>
              <h4
                className={`text-sm sm:text-base font-bold flex items-center gap-1 ${
                  isDark ? 'text-[#F5D061]' : 'text-[#2E2214] font-serif-kr'
                }`}
              >
                <BellRing className="w-4 h-4 text-[#C59B27] shrink-0" />
                <span>단문(SMS) 문자 알림 수신 번호</span>
              </h4>
            </div>
            <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-[#A69B8D]' : 'text-[#7A6F5D]'}`}>
              건당 약 20원 · 무료 푸시만 쓰실 경우 오른쪽 스위치를 OFF로 두시면 문자 비용이 나가지 않습니다.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={loadSettings}
            disabled={loading || saving}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              isDark
                ? 'bg-white/5 border-white/15 text-[#D6CEC2] hover:bg-white/10'
                : 'bg-[#FAF8F5] border-[#DDD3BF] text-[#524436] hover:bg-[#F0ECE1]'
            }`}
            title="DB에서 다시 불러오기"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleToggleEnabled}
            disabled={saving}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              enabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : isDark
                  ? 'bg-white/10 text-[#A69B8D] hover:bg-white/20'
                  : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
          >
            {enabled ? '알림 ON' : '알림 OFF'}
          </button>
        </div>
      </div>

      {schemaMissing && (
        <div className="px-2.5 py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-700 dark:text-amber-300">
          ⚠️ DB 컬럼이 아직 추가되지 않았습니다. Supabase SQL Editor에서{' '}
          <code className="font-mono font-bold">supabase_upgrade_notify_phones.sql</code>을 실행해 주세요.
        </div>
      )}

      {/* 등록된 수신 번호 목록 */}
      <div className="flex flex-wrap gap-1.5">
        {phones.length === 0 ? (
          <span className={`text-[11px] ${isDark ? 'text-[#A69B8D]' : 'text-[#8C7A68]'}`}>
            등록된 번호가 없습니다. 아래에서 번호를 추가해 주세요.
          </span>
        ) : (
          phones.map((phone) => (
            <span
              key={phone}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-mono font-semibold border ${
                isDark
                  ? 'bg-[#2A2118] border-[#C59B27]/40 text-[#F5D061]'
                  : 'bg-[#FAF6EE] border-[#D8CBB3] text-[#2E2214]'
              }`}
            >
              <span>{phone}</span>
              <button
                type="button"
                onClick={() => handleRemovePhone(phone)}
                disabled={saving}
                className={`p-0.5 rounded-full transition cursor-pointer ${
                  isDark
                    ? 'hover:bg-red-500/30 text-[#D6CEC2] hover:text-red-300'
                    : 'hover:bg-red-100 text-[#8C7A68] hover:text-red-600'
                }`}
                title={`${phone} 삭제`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
      </div>

      {/* 번호 추가 입력창 */}
      <div className="flex items-center gap-2">
        <input
          type="tel"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAddPhone()
            }
          }}
          placeholder="추가할 번호 입력 (예: 010-1234-5678)"
          className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-mono border focus:outline-none ${
            isDark
              ? 'bg-black/50 border-white/15 text-white focus:border-[#F5D061]'
              : 'bg-[#FAF8F5] border-[#D4CBB8] text-[#1E1914] focus:border-[#C59B27]'
          }`}
        />
        <button
          type="button"
          onClick={handleAddPhone}
          disabled={saving || !phoneInput.trim()}
          className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-[#C59B27] hover:bg-[#B2891F] disabled:opacity-50 text-white font-bold text-sm shadow-xs cursor-pointer transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>추가</span>
        </button>
        <button
          type="button"
          onClick={() => persistToDb(phones, enabled, '✅ 수신 번호 설정이 DB에 저장되었습니다.')}
          disabled={saving}
          className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl font-bold text-xs border cursor-pointer transition shrink-0 ${
            isDark
              ? 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              : 'bg-[#FAF8F5] hover:bg-[#F0ECE1] border-[#D4CBB8] text-[#2E2214]'
          }`}
          title="수동 저장"
        >
          <Save className="w-3.5 h-3.5" />
        </button>
      </div>
      </div>
      )}
    </div>
  )
}
