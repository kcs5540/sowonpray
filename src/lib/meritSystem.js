// src/lib/meritSystem.js
// 제주 소원사 및 SaaS 멀티테넌트 사찰별 공덕 포인트 시스템 공식 5대 신행 규격
// 기본값 (DB 정책 테이블 조회 전/실패 시 안전 fallback):
// 1. 소원등 켜기: 1회 점등 시 300 공덕 (한도 1일 300)
// 2. 대웅전 참배: 들어갔다 나오면 300 공덕 (한도 1일 300)
// 3. 한줄 사경: 1회 사경 시 300 공덕 (한도 1일 300)
// 4. 인연 전달 한 사람: 상대방이 소원등 켰을 경우 1,000 공덕 (한도 1일 10회 = 10,000)
// 5. (신규) 인연 받은 사람: 상대방이 소원등 켰을 경우 1,000 공덕 (1일 1,000)

import { supabase } from './supabase'
import { getCurrentTempleId } from './templeConfig'

export const DEFAULT_MERIT_POLICY = {
  temple_id: 'sowonsa',
  lantern_points: 300,
  sanctuary_points: 300,
  sutra_points: 300,
  inyeon_giver_points: 1000,
  inyeon_receiver_points: 1000,
  inyeon_daily_max_count: 10,
  usage_notice: '',
  effective_from: null,
  updated_at: null,
}

let activePolicy = { ...DEFAULT_MERIT_POLICY }
const policyListeners = new Set()

const notifyPolicyListeners = () => {
  policyListeners.forEach((cb) => {
    try {
      cb(activePolicy)
    } catch (e) {}
  })
}

export const getActiveMeritPolicy = () => activePolicy

export const subscribeMeritPolicy = (listener) => {
  if (typeof listener !== 'function') return () => {}
  policyListeners.add(listener)
  return () => policyListeners.delete(listener)
}

export const buildMeritRules = (policy = activePolicy) => {
  const p = policy || DEFAULT_MERIT_POLICY
  const lanternPts = Number(p.lantern_points) || DEFAULT_MERIT_POLICY.lantern_points
  const sanctuaryPts = Number(p.sanctuary_points) || DEFAULT_MERIT_POLICY.sanctuary_points
  const sutraPts = Number(p.sutra_points) || DEFAULT_MERIT_POLICY.sutra_points
  const giverPts = Number(p.inyeon_giver_points) || DEFAULT_MERIT_POLICY.inyeon_giver_points
  const receiverPts = Number(p.inyeon_receiver_points) || DEFAULT_MERIT_POLICY.inyeon_receiver_points
  const giverMaxCount = Number(p.inyeon_daily_max_count) || DEFAULT_MERIT_POLICY.inyeon_daily_max_count
  const giverDailyMax = giverPts * giverMaxCount

  return {
    LANTERN: {
      key: 'lantern',
      name: '소원등 점등',
      shortName: '소원등 켜기',
      icon: '🪔',
      pointsPerUnit: lanternPts,
      dailyMax: lanternPts,
      unitName: '회',
      desc: `1회 점등 시 ${lanternPts.toLocaleString()} 공덕 (1일 최대 ${lanternPts.toLocaleString()} 공덕)`,
    },
    SANCTUARY: {
      key: 'sanctuary',
      name: '대웅전 참배',
      shortName: '대웅전 참배',
      icon: '🏛️',
      pointsPerUnit: sanctuaryPts,
      dailyMax: sanctuaryPts,
      unitName: '회',
      desc: `들어갔다 나오면 ${sanctuaryPts.toLocaleString()} 공덕 (1일 최대 ${sanctuaryPts.toLocaleString()} 공덕)`,
    },
    SUTRA: {
      key: 'sutra',
      name: '한줄사경 정진',
      shortName: '한줄 사경',
      icon: '✍️',
      pointsPerUnit: sutraPts,
      dailyMax: sutraPts,
      unitName: '회',
      desc: `1회 사경 시 ${sutraPts.toLocaleString()} 공덕 (1일 최대 ${sutraPts.toLocaleString()} 공덕)`,
    },
    INYEON_GIVER: {
      key: 'inyeon_giver',
      name: '인연 전달 한 사람',
      shortName: '인연 전달',
      icon: '🤝',
      pointsPerUnit: giverPts,
      dailyMax: giverDailyMax,
      dailyMaxCount: giverMaxCount,
      unitName: '회',
      desc: `상대방이 소원등 켰을 경우 ${giverPts.toLocaleString()} 공덕 (한도 1일 ${giverDailyMax.toLocaleString()})`,
    },
    INYEON_RECEIVER: {
      key: 'inyeon_receiver',
      name: '신규회원공덕',
      shortName: '신규회원공덕',
      icon: '🌸',
      pointsPerUnit: receiverPts,
      dailyMax: receiverPts,
      unitName: '회',
      desc: `신규 가입 후 점등 시 ${receiverPts.toLocaleString()} 공덕`,
    },
  }
}

export const MERIT_RULES = buildMeritRules(DEFAULT_MERIT_POLICY)

const syncExportedMeritRules = (policy) => {
  const next = buildMeritRules(policy)
  Object.keys(next).forEach((k) => {
    MERIT_RULES[k] = next[k]
  })
}

export const getMeritRules = () => buildMeritRules(activePolicy)

/**
 * 현재 사찰(temple_id)의 유효한 공덕 정책을 Supabase(temple_merit_policies)에서 조회하여 반영합니다.
 * effective_from <= now() 중 가장 최신 정책 1건을 사용하며, 실패/미존재 시 DEFAULT_MERIT_POLICY 유지.
 */
export async function fetchTempleMeritPolicy(templeId = null) {
  const resolvedTempleId = templeId || getCurrentTempleId() || 'sowonsa'
  if (!supabase) return activePolicy
  try {
    const nowIso = new Date().toISOString()
    const { data, error } = await supabase
      .from('temple_merit_policies')
      .select('temple_id, lantern_points, sanctuary_points, sutra_points, inyeon_giver_points, inyeon_receiver_points, inyeon_daily_max_count, usage_notice, effective_from, updated_at')
      .eq('temple_id', resolvedTempleId)
      .lte('effective_from', nowIso)
      .order('effective_from', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error || !data) {
      return activePolicy
    }

    activePolicy = {
      ...DEFAULT_MERIT_POLICY,
      ...data,
      temple_id: data.temple_id || resolvedTempleId,
    }
    syncExportedMeritRules(activePolicy)
    notifyPolicyListeners()
    return activePolicy
  } catch (err) {
    console.warn('fetchTempleMeritPolicy fallback to default:', err)
    return activePolicy
  }
}

/**
 * 관리자용: 해당 사찰의 공덕 정책 변경 이력(과거/현재/예약 포함) 전체 조회
 */
export async function fetchTempleMeritPolicyHistory(templeId = null) {
  const resolvedTempleId = templeId || getCurrentTempleId() || 'sowonsa'
  if (!supabase) return []
  try {
    const { data, error } = await supabase
      .from('temple_merit_policies')
      .select('id, temple_id, lantern_points, sanctuary_points, sutra_points, inyeon_giver_points, inyeon_receiver_points, inyeon_daily_max_count, usage_notice, effective_from, updated_at, note')
      .eq('temple_id', resolvedTempleId)
      .order('effective_from', { ascending: false })
      .limit(30)

    if (error) {
      console.warn('fetchTempleMeritPolicyHistory error:', error)
      return []
    }
    return data || []
  } catch (err) {
    console.warn('fetchTempleMeritPolicyHistory exception:', err)
    return []
  }
}

/**
 * 관리자용: 사찰 공덕 정책 저장 (즉시 적용 또는 예약 적용)
 */
export async function saveTempleMeritPolicy({
  adminCode,
  templeId = null,
  lanternPoints,
  sanctuaryPoints,
  sutraPoints,
  inyeonGiverPoints,
  inyeonReceiverPoints,
  inyeonDailyMaxCount,
  usageNotice = '',
  effectiveFrom = null,
  note = '',
}) {
  if (!supabase || !adminCode) return { ok: false, reason: 'missing_params' }
  const resolvedTempleId = templeId || getCurrentTempleId() || 'sowonsa'
  try {
    const { data, error } = await supabase.rpc('upsert_temple_merit_policy', {
      p_admin_code: adminCode,
      p_temple_id: resolvedTempleId,
      p_lantern_points: Number(lanternPoints),
      p_sanctuary_points: Number(sanctuaryPoints),
      p_sutra_points: Number(sutraPoints),
      p_inyeon_giver_points: Number(inyeonGiverPoints),
      p_inyeon_receiver_points: Number(inyeonReceiverPoints),
      p_inyeon_daily_max_count: Number(inyeonDailyMaxCount),
      p_usage_notice: usageNotice || '',
      p_effective_from: effectiveFrom || new Date().toISOString(),
      p_note: note || '',
    })

    if (error) {
      console.error('saveTempleMeritPolicy error:', error)
      return { ok: false, reason: error.message || 'rpc_error' }
    }
    if (!data?.ok) {
      return data || { ok: false, reason: 'unknown' }
    }

    await fetchTempleMeritPolicy(resolvedTempleId)
    return data
  } catch (err) {
    console.error('saveTempleMeritPolicy exception:', err)
    return { ok: false, reason: 'exception' }
  }
}

/**
 * 관리자용: 아직 시작되지 않은 예약 정책 삭제(취소)
 */
export async function deleteScheduledMeritPolicy(id, adminCode, templeId = null) {
  if (!supabase || !id || !adminCode) return { ok: false, reason: 'missing_params' }
  const resolvedTempleId = templeId || getCurrentTempleId() || 'sowonsa'
  try {
    const { data, error } = await supabase.rpc('delete_scheduled_merit_policy', {
      p_id: Number(id),
      p_admin_code: adminCode,
      p_temple_id: resolvedTempleId,
    })
    if (error) return { ok: false, reason: error.message || 'rpc_error' }
    return data || { ok: false }
  } catch (err) {
    return { ok: false, reason: 'exception' }
  }
}

// 🇰🇷 대한민국 표준시(KST / Asia/Seoul) 공식 시간 엔진
// 사용자의 PC/스마트폰 로컬 시계 왜곡이나 해외 접속에 영향을 받지 않고,
// 제주 소원사 본원 및 서버 DB(now() at time zone 'Asia/Seoul')와 100% 동일한 기준 적용
export const getKoreaTime = (baseDate = new Date()) => {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    const parts = formatter.formatToParts(baseDate)
    const map = {}
    parts.forEach((p) => { map[p.type] = p.value })
    return {
      year: parseInt(map.year, 10),
      month: parseInt(map.month, 10),
      day: parseInt(map.day, 10),
      hour: parseInt(map.hour, 10),
      minute: parseInt(map.minute, 10),
      second: parseInt(map.second, 10),
      dateKey: `${map.year}-${map.month}-${map.day}`, // YYYY-MM-DD (KST)
    }
  } catch (e) {
    // 구형 브라우저 안전 대비 UTC+9 오프셋 수동 계산 fallback
    const utc = baseDate.getTime() + baseDate.getTimezoneOffset() * 60000
    const kst = new Date(utc + 9 * 3600000)
    const year = kst.getFullYear()
    const month = String(kst.getMonth() + 1).padStart(2, '0')
    const day = String(kst.getDate()).padStart(2, '0')
    return {
      year: kst.getFullYear(),
      month: kst.getMonth() + 1,
      day: kst.getDate(),
      hour: kst.getHours(),
      minute: kst.getMinutes(),
      second: kst.getSeconds(),
      dateKey: `${year}-${month}-${day}`,
    }
  }
}

// 🇰🇷 대한민국 표준시(KST) 오늘 날짜 키 (자정 00:00:00 정확 리셋)
export const getTodayKey = () => {
  return getKoreaTime().dateKey
}

/**
 * 특정 활동의 오늘 적립 현황 조회 (클라우드 DB 동기화 지원)
 */
export const getDailyMeritInfo = (activityKey, userCode = 'guest', cloudPoints = null) => {
  const rule = Object.values(MERIT_RULES).find((r) => r.key === activityKey)
  if (!rule) {
    return {
      key: activityKey,
      points: 0,
      count: 0,
      remainingPoints: 0,
      dailyMax: 0,
      isMax: false,
    }
  }

  const today = getTodayKey()
  const storageKey = `sowon_daily_merit_${activityKey}_${userCode || 'guest'}_${today}`
  
  // 🌟 클라우드 DB와 로컬 정진 내역의 안전한 병합: DB가 방금 생성되어 비어있더라도 로컬에 기록된 오늘 정진 내역을 0으로 덮어쓰지 않음
  let currentPoints = 0
  let localPoints = 0
  try {
    const val = localStorage.getItem(storageKey)
    if (val) localPoints = parseInt(val, 10) || 0
  } catch (e) {}

  if (cloudPoints !== null && cloudPoints !== undefined) {
    currentPoints = Math.max(Number(cloudPoints) || 0, localPoints)
  } else {
    currentPoints = localPoints
  }

  const currentCount =
    rule.dailyMax === rule.pointsPerUnit
      ? currentPoints > 0
        ? 1
        : 0
      : rule.pointsPerUnit > 0
        ? Math.min(rule.dailyMaxCount || Infinity, Math.floor(currentPoints / rule.pointsPerUnit))
        : 0
  const maxPoints = rule.dailyMax
  const isMax = maxPoints !== null && currentPoints >= maxPoints
  const remainingPoints = maxPoints !== null ? Math.max(0, maxPoints - currentPoints) : Infinity

  return {
    ...rule,
    currentPoints,
    currentCount,
    remainingPoints,
    isMax,
  }
}

/**
 * 일일 신행 공덕을 Supabase 클라우드 DB에 실시간 백업/동기화
 */
export async function syncDailyMeritToCloud(activityKey, userCode, points) {
  if (!supabase || !userCode || userCode === 'guest') return
  try {
    const today = getTodayKey()
    const { data: member } = await supabase.from('members').select('extra_data').eq('code', userCode).maybeSingle()
    if (!member) return
    const extra = member.extra_data || {}
    const daily = extra.daily_merits || {}
    const todayDaily = daily[today] || {}
    todayDaily[activityKey] = Math.max(Number(todayDaily[activityKey]) || 0, points)
    daily[today] = todayDaily
    await supabase.from('members').update({ extra_data: { ...extra, daily_merits: daily } }).eq('code', userCode)
  } catch (err) {
    console.error('syncDailyMeritToCloud note:', err)
  }
}

/**
 * 모든 5대 신행 활동의 오늘 적립 현황 종합 조회
 */
export const getAllDailyMeritSummary = (userCode = 'guest') => {
  const summary = {}
  let totalTodayEarned = 0

  Object.values(MERIT_RULES).forEach((rule) => {
    const info = getDailyMeritInfo(rule.key, userCode)
    summary[rule.key] = info
    totalTodayEarned += info.currentPoints
  })

  return {
    items: summary,
    totalTodayEarned,
  }
}

/**
 * 공덕 포인트 적립 실행
 * @param {string} activityKey - 'lantern' | 'sutra' | 'bow' | 'moktak' | 'yeomju'
 * @param {string} userCode - 회원 식별 코드 또는 'guest'
 * @param {number} customUnits - 단위 수량 (기본 1)
 * @returns {object} { earnedPoints, currentDailyPoints, maxDailyPoints, isMax, isNewlyMax, message }
 */
export const awardMerit = (activityKey, userCode = 'guest', customUnits = 1, cloudPoints = null) => {
  const rule = Object.values(MERIT_RULES).find((r) => r.key === activityKey)
  if (!rule) {
    return { earnedPoints: 0, isMax: false, isNewlyMax: false, currentDailyPoints: 0, message: '' }
  }

  const today = getTodayKey()
  const code = userCode || 'guest'
  const storageKey = `sowon_daily_merit_${activityKey}_${code}_${today}`
  let currentPoints = 0
  let localPoints = 0
  try {
    const val = localStorage.getItem(storageKey)
    if (val) localPoints = parseInt(val, 10) || 0
  } catch (e) {}

  if (cloudPoints !== null && cloudPoints !== undefined) {
    currentPoints = Math.max(Number(cloudPoints) || 0, localPoints)
  } else {
    currentPoints = localPoints
  }

  const maxPoints = rule.dailyMax
  if (maxPoints !== null && currentPoints >= maxPoints) {
    return {
      earnedPoints: 0,
      isMax: true,
      isNewlyMax: false,
      currentDailyPoints: currentPoints,
      maxDailyPoints: maxPoints,
      message: `오늘의 ${rule.shortName} 공덕(최대 ${maxPoints.toLocaleString()} 공덕)을 모두 달성하셨습니다 🙏`,
    }
  }

  const desiredAdd = rule.pointsPerUnit * customUnits
  let pointsToAdd = desiredAdd
  if (maxPoints !== null) {
    pointsToAdd = Math.min(desiredAdd, maxPoints - currentPoints)
  }

  const nextPoints = currentPoints + pointsToAdd
  try {
    localStorage.setItem(storageKey, String(nextPoints))
  } catch (e) {}

  // ☁️ Supabase 클라우드 실시간 동기화 (전국 모든 기기 공덕 실시간 일치)
  syncDailyMeritToCloud(activityKey, code, nextPoints)

  const isNowMax = maxPoints !== null && nextPoints >= maxPoints

  let message = ''
  if (isNowMax) {
    message = `🎉 오늘의 ${rule.shortName} 정진(${maxPoints.toLocaleString()} 공덕)을 원만 달성하셨습니다!`
  } else if (maxPoints !== null) {
    message = `+${pointsToAdd} 공덕 적립 (${nextPoints.toLocaleString()}/${maxPoints.toLocaleString()} 공덕)`
  } else {
    message = `+${pointsToAdd} 공덕 적립`
  }

  return {
    earnedPoints: pointsToAdd,
    currentDailyPoints: nextPoints,
    maxDailyPoints: maxPoints,
    isMax: isNowMax,
    isNewlyMax: isNowMax && currentPoints < maxPoints,
    message,
  }
}


// =====================================================================
// 🏦 공덕 거래 장부 방식 (회원 공덕의 유일한 적립 통로)
// 점수 규정·중복 방지·하루 한도는 DB 함수 grant_merit 와 merit_ledger 표가 책임진다.
// 앱은 호출만 하고, 응답으로 받은 balance(누적)만 화면에 반영한다.
// SaaS 멀티테넌트(temple_id) 완벽 지원
// =====================================================================
export async function grantMerit(activity, memberCode, ref = '', templeId = null) {
  if (!supabase || !memberCode || memberCode === 'guest') {
    return { earned: 0, reason: 'no_supabase' }
  }
  const resolvedTempleId = templeId || getCurrentTempleId()
  try {
    const { data, error } = await supabase.rpc('grant_merit', {
      p_code: memberCode,
      p_activity: activity,
      p_ref: ref || '',
      p_temple_id: resolvedTempleId,
    })
    if (error) {
      // p_temple_id 파라미터가 아직 없는 구버전 RPC 함수 대비 안전 fallback
      if (error.message && error.message.includes('p_temple_id')) {
        const fallback = await supabase.rpc('grant_merit', {
          p_code: memberCode,
          p_activity: activity,
          p_ref: ref || '',
        })
        return fallback.data || { earned: 0, reason: 'empty' }
      }
      console.error('grant_merit error:', error)
      return { earned: 0, reason: 'error', error }
    }
    return data || { earned: 0, reason: 'empty' }
  } catch (err) {
    console.error('grant_merit exception:', err)
    return { earned: 0, reason: 'error', error: err }
  }
}

// 오늘(한국시간) 장부 합계: { lantern: 1000, sanctuary: 1000, ... }
// 🌟 전국 사찰 멀티테넌트(temple_id) 완벽 연동: 사찰별 완벽 격리 장부 집계
export async function fetchTodayLedger(memberCode, templeId = null) {
  if (!supabase || !memberCode) return {}
  const resolvedTempleId = templeId || getCurrentTempleId()
  try {
    let query = supabase
      .from('merit_ledger')
      .select('activity, points')
      .eq('member_code', memberCode)
      .eq('ledger_date', getTodayKey())

    if (resolvedTempleId) {
      query = query.or(`temple_id.eq.${resolvedTempleId},temple_id.is.null`)
    }

    const { data, error } = await query

    if (error) {
      console.warn('fetchTodayLedger query warning:', error)
      return {}
    }

    const sums = {}
    ;(data || []).forEach((r) => {
      if (r.activity === 'opening') return
      sums[r.activity] = (sums[r.activity] || 0) + (Number(r.points) || 0)
      sums[`${r.activity}_count`] = (sums[`${r.activity}_count`] || 0) + 1
    })
    return sums
  } catch (e) {
    console.error('fetchTodayLedger exception:', e)
    return {}
  }
}
