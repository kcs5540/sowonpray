import { PRAYER_CATEGORY_TEMPLATES } from '../data/templeData'

export function computeMemberPrayerAndPaymentInfo(m, prayers = [], settlements = []) {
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
