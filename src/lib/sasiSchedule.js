// 사시예불(오전 10시) 배정·회향 스케줄 및 로컬 날짜 키 유틸리티

export function formatLocalDateKey(dateObj) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function computeSasiSchedule(litTimestamp = Date.now()) {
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

export function getSasiDisplayInfo(sasiDateKey) {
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
