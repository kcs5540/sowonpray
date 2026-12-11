import React, { useState, useEffect, useCallback } from 'react'
import { BellRing, Plus, X, Save, RefreshCw } from 'lucide-react'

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
  showToast = () => {},
}) {
  const [phones, setPhones] = useState(['010-4912-1083'])
  const [enabled, setEnabled] = useState(true)
  const [phoneInput, setPhoneInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [schemaMissing, setSchemaMissing] = useState(false)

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
    <div
      className={
        isDark
          ? 'p-3.5 rounded-2xl bg-black/35 border border-[#C59B27]/30 space-y-3'
          : 'bg-white rounded-xl border border-[#DDD3BF] p-3.5 shadow-xs space-y-3'
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4
            className={`text-xs sm:text-sm font-bold flex items-center gap-1.5 ${
              isDark ? 'text-[#F5D061]' : 'text-[#2E2214] font-serif-kr'
            }`}
          >
            <BellRing className="w-4 h-4 text-[#C59B27] shrink-0" />
            <span>신규회원 가입 단문(SMS) 알림 수신 번호</span>
          </h4>
          <p className={`text-[10.5px] mt-0.5 ${isDark ? 'text-[#A69B8D]' : 'text-[#7A6F5D]'}`}>
            온라인 신규 가입 시 아래 번호들로 90바이트 이하 단문 SMS(약 20원)가 자동 발송됩니다.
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
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${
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
          className={`flex-1 px-3 py-2 rounded-xl text-xs font-mono border focus:outline-none ${
            isDark
              ? 'bg-black/50 border-white/15 text-white focus:border-[#F5D061]'
              : 'bg-[#FAF8F5] border-[#D4CBB8] text-[#1E1914] focus:border-[#C59B27]'
          }`}
        />
        <button
          type="button"
          onClick={handleAddPhone}
          disabled={saving || !phoneInput.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#C59B27] hover:bg-[#B2891F] disabled:opacity-50 text-white font-bold text-xs shadow-xs cursor-pointer transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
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
  )
}
