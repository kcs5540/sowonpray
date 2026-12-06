// 회원 계보 정규화 및 날짜 상대 포맷 유틸리티

export function normalizeMemberHierarchy(m) {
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
export function formatRelativeOrDate(dateStr) {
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
