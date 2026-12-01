/**
 * 제주 소원사 신도 권한 등급(admin_level) 및 화면 표시 직책(display_title) 공통 헬퍼
 * - 권한(admin_level)과 화면 표시 직책(display_title)을 100% 분리하여 하드코딩 사고를 원천 차단합니다.
 * - admin_level 체계:
 *     0: 일반 (관리 권한 없음)
 *     3: 3등급 · 현장 관제 (모바일 관제 센터만 접근)
 *     2: 2등급 · 종무소 전산 (모바일 관제 센터 + PC 종무소 ERP)
 *     1: 1등급 · 최고 관리자 (전체 기능 + 관리자 등급 부여/해제 권한)
 * - 화면 표시 통일 규칙: 이름 (법명, 직책)
 */

export const ADMIN_LEVEL_LABELS = {
  0: '일반 (권한 없음)',
  3: '3등급 · 현장 관제 (모바일 관제창)',
  2: '2등급 · 종무소 전산 (모바일+PC ERP)',
  1: '1등급 · 최고 관리자 (전체+등급관리)',
}

/**
 * 회원의 유효 관리자 등급(0 | 1 | 2 | 3) 산출
 * - DB의 admin_level 컬럼 값을 최우선으로 사용
 * - SQL 마이그레이션 실행 전 호환을 위해 role 기반 안전 폴백 제공
 */
export function getAdminLevel(member) {
  if (!member) return 0
  if (member.admin_level !== undefined && member.admin_level !== null && member.admin_level !== '') {
    const num = Number(member.admin_level)
    if (!Number.isNaN(num) && num >= 0 && num <= 3) return num
  }
  if (member.role === 'master') return 1
  if (member.role === 'temple_admin') return 2
  return 0
}

/** 1·2·3등급 모두 모바일 관제 센터 접근 가능 */
export function canAccessMobileAdmin(member) {
  const lvl = getAdminLevel(member)
  return lvl >= 1 && lvl <= 3
}

/** 1·2등급만 PC 종무소 ERP 전산 접근 가능 */
export function canAccessPcErp(member) {
  const lvl = getAdminLevel(member)
  return lvl === 1 || lvl === 2
}

/** 오직 1등급 최고 관리자만 타인의 관리자 등급 부여/변경 가능 */
export function isSuperAdmin(member) {
  return getAdminLevel(member) === 1
}

/** DB에 저장된 표시 직책 반환 (비어 있으면 빈 문자열) */
export function getMemberDisplayTitle(member) {
  if (!member) return ''
  const raw = member.display_title ?? member.extra_data?.display_title ?? ''
  return String(raw || '').trim()
}

/**
 * 표준 화면 이름 포맷: 이름 (법명, 직책)
 * - 법명 O, 직책 O -> "김철수 (보현행, 총괄대표)"
 * - 법명 O, 직책 X -> "송천수 (혜인)" (+ withHonorific 시 " 불자님")
 * - 법명 X, 직책 O -> "김태관 (종무소 관리자)"
 * - 법명 X, 직책 X -> "부재웅" (+ withHonorific 시 " 불자님")
 */
export function formatMemberDisplay(member, { withHonorific = true } = {}) {
  if (!member) return ''
  const name = String(member.name || '').trim()
  const dharma = String(member.dharma_name || '').trim()
  const title = getMemberDisplayTitle(member)

  const parts = []
  if (dharma) parts.push(dharma)
  if (title && title !== dharma) parts.push(title)

  const paren = parts.length > 0 ? ` (${parts.join(', ')})` : ''
  if (!withHonorific) return `${name}${paren}`
  // 직책이 없는 일반 신도는 뒤에 '불자님' 자연스럽게 부착
  return title ? `${name}${paren}` : `${name}${paren} 불자님`
}

/** 신도증/계보도 상단 배지 라벨 (직책이 있으면 직책 우선, 없으면 포교/일반 신분) */
export function getMemberBadgeLabel(member) {
  if (!member) return '일반신도'
  const title = getMemberDisplayTitle(member)
  if (title) return title
  if (member.role === 'master') return '총괄위원장'
  if (member.role === 'agent' || member.role === 'committee_head') return '포교위원장'
  if (member.role === 'committee_member') return '포교위원'
  return '일반신도'
}

/** 모바일 전자명함용 직함 텍스트 */
export function getBusinessCardRoleText(member) {
  if (!member) return '소원사 정진 불자'
  const title = getMemberDisplayTitle(member)
  if (title) return `소원사 ${title}`
  if (member.role === 'master') return '소원사 총괄대표'
  if (member.role === 'agent' || member.role === 'committee_head') return '소원사 포교위원장'
  if (member.role === 'committee_member') return '소원사 포교사'
  return '소원사 정진 불자 / 인연 추천인'
}
