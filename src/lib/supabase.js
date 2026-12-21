import { createClient } from '@supabase/supabase-js'
import { getCurrentTempleId, DEFAULT_TEMPLE_ID as FALLBACK_TEMPLE_ID } from './templeConfig'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://vmaqsnijfiiymhqmmuic.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_mqpyqG_37CW8lVIs4FDLXw_0ZzNvSHz'

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

// 휴대폰 번호에서 뒤 8자리 고유코드 추출 헬퍼 (예: '010-5214-8821' -> '52148821')
export function extractPhone8Code(input = '') {
  const digits = String(input).replace(/[^0-9]/g, '')
  if (digits.length === 11 && digits.startsWith('010')) {
    return digits.slice(3)
  }
  if (digits.length >= 8) {
    return digits.slice(-8)
  }
  return String(input).trim()
}

// 휴대폰 번호 표준 하이픈 포맷터 (예: '52148821' -> '010-5214-8821')
export function formatPhone11(input = '') {
  const digits = String(input).replace(/[^0-9]/g, '')
  const code8 = digits.length === 11 && digits.startsWith('010') ? digits.slice(3) : digits.slice(-8)
  if (code8.length === 8) {
    return `010-${code8.slice(0, 4)}-${code8.slice(4)}`
  }
  return input
}

// 신청자 성함 입력란에서 이름과 법명(괄호 표기)을 지능적으로 분리 파싱하는 엔진
// 예: '홍길동 (무량심)' -> { name: '홍길동', dharmaName: '무량심' }
// 예: '홍길동' -> { name: '홍길동', dharmaName: '' }
export function parseNameAndDharmaName(input = '') {
  if (!input) return { name: '', dharmaName: '' }
  const raw = String(input).trim()
  const match = raw.match(/^([^(（\[]+)\s*[(\[（]([^)）\]]+)[)\]）]/)
  if (match) {
    return {
      name: match[1].trim(),
      dharmaName: match[2].trim(),
    }
  }
  return {
    name: raw,
    dharmaName: '',
  }
}

// 기본 사찰 식별자 (접속 도메인/파라미터에 따라 자동 감지, 기본값: 제주 소원사)
export const DEFAULT_TEMPLE_ID = getCurrentTempleId() || FALLBACK_TEMPLE_ID

// 천간(10간) 및 지지(12지) 배열
const CHEONGAN = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계']
const JIJI = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해']
const ZODIAC_ANIMALS = ['쥐띠', '소띠', '호랑이띠', '토끼띠', '용띠', '뱀띠', '말띠', '양띠', '원숭이띠', '닭띠', '개띠', '돼지띠']

// 양력 입춘(Ipchun) 날짜(2월 N일) 근사 계산 (1900~2099년)
function getIpchunDay(year) {
  if (year >= 1900 && year < 2000) {
    return Math.round(4.15 + 0.2422 * (year - 1900) - Math.floor((year - 1900) / 4))
  }
  if (year >= 2000 && year <= 2099) {
    return Math.round(3.87 + 0.2422 * (year - 2000) - Math.floor((year - 2000) / 4))
  }
  return 4
}

// 1920~2030년 음력 1월 1일(설날)의 양력 MMDD 기준표 (음력 1월 초순 입춘 전 자동 판별용)
const SEOLLAL_MMDD_1920_2030 = '0220,0208,0128,0216,0205,0124,0213,0202,0123,0210,0130,0217,0206,0126,0214,0204,0124,0211,0131,0219,0208,0127,0215,0205,0125,0213,0202,0122,0210,0129,0217,0206,0127,0214,0204,0124,0212,0131,0218,0208,0128,0215,0205,0125,0213,0202,0121,0209,0130,0217,0206,0127,0215,0203,0123,0211,0131,0218,0207,0128,0216,0205,0125,0213,0202,0220,0209,0129,0217,0206,0127,0215,0204,0123,0210,0131,0219,0207,0128,0216,0205,0124,0212,0201,0122,0209,0129,0218,0207,0126,0214,0203,0123,0210,0131,0219,0208,0128,0216,0205,0125,0212,0201,0122,0210,0129,0217,0207,0126,0213,0202'.split(',')

function isLunarBeforeIpchun(year, lunarMonth, lunarDay, ipchunDay) {
  if (lunarMonth !== 1 || !lunarDay || year < 1920 || year > 2030) return false
  const mmdd = SEOLLAL_MMDD_1920_2030[year - 1920]
  if (!mmdd) return false
  const sm = parseInt(mmdd.slice(0, 2), 10)
  const sd = parseInt(mmdd.slice(2, 4), 10)
  const seollalMs = Date.UTC(year, sm - 1, sd)
  const approxSolarMs = seollalMs + (lunarDay - 1) * 86400000
  const ipchunMs = Date.UTC(year, 1, ipchunDay)
  return approxSolarMs < ipchunMs
}

// 태어난 연도·월·일로부터 사주 육십간지(예: 1962년 -> 임인생) 및 12간지 띠(호랑이띠) 자동 계산 엔진
// 4자리(1975), 8자리(19750512), 6자리(750512), 2자리(75), 날짜형(1975-05-12) 등 전 형식 지원
// 양력 입춘(2월 4일경) 이전 출생자는 전년도 간지로 자동 보정하며, beforeIpchunOverride로 수동 토글 지원
export function computeZodiacAndGanji(birthYearInput, lunarSolar = '양력', beforeIpchunOverride = null) {
  const empty = { ganji: '', animal: '', label: '', year: null, sajuYear: null, month: null, day: null, isEarlyMonth: false, isBeforeIpchun: false }
  if (!birthYearInput) return empty
  const cleanStr = String(birthYearInput).replace(/[^0-9]/g, '')
  if (!cleanStr) return empty

  let year = null
  let month = null
  let day = null

  if (cleanStr.length >= 4) {
    const first4 = parseInt(cleanStr.slice(0, 4), 10)
    if (first4 >= 1900 && first4 <= 2100) {
      year = first4
      if (cleanStr.length >= 6) {
        const mm = parseInt(cleanStr.slice(4, 6), 10)
        if (mm >= 1 && mm <= 12) month = mm
      }
      if (cleanStr.length >= 8) {
        const dd = parseInt(cleanStr.slice(6, 8), 10)
        if (dd >= 1 && dd <= 31) day = dd
      }
    } else if (cleanStr.length === 6) {
      // 6자리 주민번호 앞자리 (예: 750512 -> 1975, 050312 -> 2005)
      const yy = parseInt(cleanStr.slice(0, 2), 10)
      year = yy > 30 ? 1900 + yy : 2000 + yy
      const mm = parseInt(cleanStr.slice(2, 4), 10)
      const dd = parseInt(cleanStr.slice(4, 6), 10)
      if (mm >= 1 && mm <= 12) month = mm
      if (dd >= 1 && dd <= 31) day = dd
    }
  } else if (cleanStr.length === 2) {
    const yy = parseInt(cleanStr, 10)
    year = yy > 30 ? 1900 + yy : 2000 + yy
  }

  if (!year || isNaN(year) || year < 1900 || year > 2100) {
    return empty
  }

  const ipchunDay = getIpchunDay(year)
  const isEarlyMonth = Boolean(month && (month === 1 || month === 2))
  const isAutoBeforeIpchun = Boolean(
    month &&
      day &&
      (lunarSolar === '음력'
        ? isLunarBeforeIpchun(year, month, day, ipchunDay)
        : month === 1 || (month === 2 && day < ipchunDay))
  )
  const isBeforeIpchun = typeof beforeIpchunOverride === 'boolean' ? beforeIpchunOverride : isAutoBeforeIpchun
  const sajuYear = isBeforeIpchun ? year - 1 : year

  // 서기 4년이 갑자년(甲子年) 기준
  const ganIndex = (sajuYear - 4) % 10
  const jiIndex = (sajuYear - 4) % 12
  const gan = CHEONGAN[(ganIndex + 10) % 10]
  const ji = JIJI[(jiIndex + 12) % 12]
  const animal = ZODIAC_ANIMALS[(jiIndex + 12) % 12]
  const ganji = `${gan}${ji}생`
  const label = `${ganji} (${animal})`
  return { ganji, animal, label, year, sajuYear, month, day, isEarlyMonth, isBeforeIpchun }
}

// 통합 회원 초기 시드 데이터 (총괄대표 + 소원사본부 + 포교사 + 일반신도)
// 기본 간편 비밀번호(password_pin): '0000'
export const INITIAL_MEMBERS = [
  {
    temple_id: 'sowonsa',
    code: '33065540',
    phone: '010-3306-5540',
    password_pin: '0000',
    name: '김철수',
    dharma_name: '',
    birth_date: '1970-01-01',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시',
    family_memo: '제주 소원사 전국 포교위원장 (총괄대표)',
    role: 'master',
    parent_code: '55570267',
    bank_name: '농협',
    bank_account: '301-0000-0000-01',
    account_holder: '김철수',
    merit_count: 50,
    believers_count: 16,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '55570267',
    phone: '010-5557-0267',
    password_pin: '0267',
    name: '양영문',
    dharma_name: '창건주',
    birth_date: '1960-03-15',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 죽성서길 75 (제주 소원사)',
    family_memo: '제주 소원사 창건주 겸 신도회장 (사찰 최고 대표책임자)',
    role: 'temple_admin',
    parent_code: null,
    bank_name: '농협',
    bank_account: '301-0324-0024-41',
    account_holder: '소원사',
    merit_count: 320,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '22662207',
    phone: '010-2266-2207',
    password_pin: '2207',
    name: '양형심',
    dharma_name: '대지월',
    birth_date: '',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 죽성서길 75 (제주 소원사)',
    family_memo: '제주 소원사 종무소 사무장 (사찰 행정 및 관제센터 관리자)',
    role: 'temple_admin',
    parent_code: '33065540',
    bank_name: '',
    bank_account: '',
    account_holder: '',
    merit_count: 1,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '30127294',
    phone: '010-3012-7294',
    password_pin: '7294',
    name: '오길천',
    dharma_name: '',
    birth_date: '',
    lunar_solar: '음력',
    address: '',
    family_memo: '대웅전 소원등(가족건강) 신청으로 전산 자동 등록됨',
    role: 'believer',
    parent_code: '33065540',
    bank_name: '',
    bank_account: '',
    account_holder: '',
    merit_count: 1,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { registered_via: 'wish_lantern' },
  },
  {
    code: '52148821',
    phone: '010-5214-8821',
    password_pin: '0000',
    name: '김연화',
    dharma_name: '연화심',
    birth_date: '1963-04-08',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 노형동',
    family_memo: '남편(박건우), 장남(박진호) 무병장수 발원',
    role: 'believer',
    parent_code: '33065540',
    bank_name: '제주은행',
    bank_account: '401-12-882100',
    account_holder: '김연화',
    merit_count: 215,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '53872248',
    phone: '010-5387-2248',
    password_pin: '2248',
    name: '유광수',
    dharma_name: '',
    birth_date: '',
    lunar_solar: '음력',
    address: '제주특별자치도',
    family_memo: '소원사 공식 등록 포교위원장',
    role: 'agent',
    parent_code: '33065540',
    bank_name: '',
    bank_account: '',
    account_holder: '유광수',
    merit_count: 10,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '91010002',
    phone: '010-9101-0002',
    password_pin: '0002',
    name: '이진우',
    dharma_name: '진각심',
    birth_date: '1975-06-12',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 노형동',
    family_memo: '유광수 포교위원장 산하 신도',
    role: 'believer',
    parent_code: '53872248',
    bank_name: '농협',
    bank_account: '302-9101-0002-11',
    account_holder: '이진우',
    merit_count: 45,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '83855838',
    phone: '010-8385-5838',
    password_pin: '5838',
    name: '오다혜',
    dharma_name: '',
    birth_date: '',
    lunar_solar: '음력',
    address: '제주특별자치도',
    family_memo: '소원사 공식 등록 포교위원장',
    role: 'agent',
    parent_code: '33065540',
    bank_name: '',
    bank_account: '',
    account_holder: '오다혜',
    merit_count: 10,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '35651669',
    phone: '010-3565-1669',
    password_pin: '1669',
    name: '임평종',
    dharma_name: '',
    birth_date: '',
    lunar_solar: '음력',
    address: '제주특별자치도',
    family_memo: '소원사 공식 등록 포교위원장',
    role: 'agent',
    parent_code: '33065540',
    bank_name: '',
    bank_account: '',
    account_holder: '임평종',
    merit_count: 10,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '88321920',
    phone: '010-8832-1920',
    password_pin: '0000',
    name: '이자비',
    dharma_name: '자비행',
    birth_date: '1965-09-12',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 연동',
    family_memo: '가족 화목 및 사업 번창 발원',
    role: 'believer',
    parent_code: '83855838',
    bank_name: '농협',
    bank_account: '352-8832-1920-13',
    account_holder: '이자비',
    merit_count: 144,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '39110944',
    phone: '010-3911-0944',
    password_pin: '0000',
    name: '고청정',
    dharma_name: '청정월',
    birth_date: '1968-11-20',
    lunar_solar: '음력',
    address: '제주특별자치도 서귀포시 중문동',
    family_memo: '부모님 생전예수재 공덕 발원',
    role: 'believer',
    parent_code: '35651669',
    bank_name: '국민은행',
    bank_account: '110-391-109440',
    account_holder: '고청정',
    merit_count: 96,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '77123301',
    phone: '010-7712-3301',
    password_pin: '0000',
    name: '강무량',
    dharma_name: '무량수',
    birth_date: '1961-07-03',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 아라동',
    family_memo: '조상 영가 극락왕생 발원',
    role: 'believer',
    parent_code: '33065540',
    bank_name: '수협',
    bank_account: '1010-7712-3301',
    account_holder: '강무량',
    merit_count: 112,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '82341088',
    phone: '010-8234-1088',
    password_pin: '0000',
    name: '이정숙',
    dharma_name: '무량화',
    birth_date: '1964-02-19',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 애월읍 애월로 12',
    family_memo: '배우자 김성수(59년생), 장녀 김미영(90년생) 건강 발원',
    family_members: [
      {
        id: 'fm-1',
        relation: '세주(가장)',
        name: '김성수',
        birth_year: '1959',
        birth_date: '1959-05-14',
        lunar_solar: '음력',
        ganji: '기해생',
        animal: '돼지띠',
        dharma_name: '',
      },
      {
        id: 'fm-2',
        relation: '배우자',
        name: '이정숙',
        birth_year: '1964',
        birth_date: '1964-02-19',
        lunar_solar: '음력',
        ganji: '갑진생',
        animal: '용띠',
        dharma_name: '무량화',
      },
      {
        id: 'fm-3',
        relation: '장녀',
        name: '김미영',
        birth_year: '1990',
        birth_date: '1990-11-03',
        lunar_solar: '양력',
        ganji: '경오생',
        animal: '말띠',
        dharma_name: '',
      },
    ],
    role: 'believer',
    parent_code: '53872248',
    bank_name: '',
    bank_account: '',
    account_holder: '',
    merit_count: 1,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  {
    code: '33217745',
    phone: '010-3321-7745',
    password_pin: '0000',
    name: '박성훈',
    dharma_name: '청산',
    birth_date: '1967-08-25',
    lunar_solar: '양력',
    address: '제주특별자치도 제주시 일도이동',
    family_memo: '부친(박영길)·모친(한순자) 생전예수재 황금위패 봉안',
    role: 'believer',
    parent_code: '83855838',
    bank_name: '',
    bank_account: '',
    account_holder: '',
    merit_count: 54,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {},
  },
  // ==================== 🪔 [테스트용] 기간 만료 소등(소등 상태) 신도 10인 ====================
  {
    temple_id: 'sowonsa',
    code: '71011001',
    phone: '010-7101-1001',
    password_pin: '1001',
    name: '박명순',
    dharma_name: '보현심',
    birth_date: '1962-04-15',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 신대로 45 (연동)',
    family_memo: '작년 1년 인등 만료 신도 (재등 권선 대상)',
    role: 'believer',
    parent_code: '33065540',
    bank_name: '농협',
    bank_account: '302-7101-1001-11',
    account_holder: '박명순',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {
      lantern_status: 'off',
      recent_wish_text: '작년 1년 인등 만료 (소등 상태 - 재등 권선 요망)',
      recent_wish_category: '가족건강',
      admin_notes: '2025년 1년 인등 봉안 후 기간 만료되어 현재 소등 상태입니다. 재점등 안내 문자 발송 대상.'
    },
    family_members: [
      {
        relation: '배우자',
        name: '강동원',
        birth_date: '1959-11-03',
        lunar_solar: '음력',
        ganji: '기해',
        animal: '돼지',
        wish: '건강 회복 및 장수'
      }
    ]
  },
  {
    temple_id: 'sowonsa',
    code: '71021002',
    phone: '010-7102-1002',
    password_pin: '1002',
    name: '이정숙',
    dharma_name: '대원행',
    birth_date: '1967-08-22',
    lunar_solar: '음력',
    address: '제주특별자치도 서귀포시 서홍로 88',
    family_memo: '100일 특별기도 회향 후 만료 소등',
    role: 'believer',
    parent_code: '33065540',
    bank_name: '제주은행',
    bank_account: '402-7102-1002-22',
    account_holder: '이정숙',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: {
      lantern_status: 'off',
      recent_wish_text: '100일 특별기도 완료 후 소등',
      recent_wish_category: '사업번창',
      admin_notes: '100일 기도 완료 후 소등 상태. 신년 가족 인등 권선 상담 요망.'
    }
  },
  {
    temple_id: 'sowonsa',
    code: '71031003',
    phone: '010-7103-1003',
    password_pin: '1003',
    name: '최영희',
    dharma_name: '자비화',
    birth_date: '1971-02-19',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 일도이동 124',
    family_memo: '소원등 기간 만료 (소등)',
    role: 'believer',
    parent_code: '53872248',
    bank_name: '',
    bank_account: '',
    account_holder: '',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off', recent_wish_text: '등 만료 (소등)', recent_wish_category: '자녀합격' }
  },
  {
    temple_id: 'sowonsa',
    code: '71041004',
    phone: '010-7104-1004',
    password_pin: '1004',
    name: '정순옥',
    dharma_name: '진여심',
    birth_date: '1958-12-05',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 중앙로 210',
    family_memo: '소등 상태 신도',
    role: 'believer',
    parent_code: '33065540',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71051005',
    phone: '010-7105-1005',
    password_pin: '1005',
    name: '강미자',
    dharma_name: '연화경',
    birth_date: '1965-06-30',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 아라일동 55',
    family_memo: '소원등 만료 소등',
    role: 'believer',
    parent_code: '53872248',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71061006',
    phone: '010-7106-1006',
    password_pin: '1006',
    name: '한선옥',
    dharma_name: '관음행',
    birth_date: '1973-10-14',
    lunar_solar: '음력',
    address: '제주특별자치도 서귀포시 동홍로 32',
    family_memo: '소등 상태 신도',
    role: 'believer',
    parent_code: '33065540',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71071007',
    phone: '010-7107-1007',
    password_pin: '1007',
    name: '오금자',
    dharma_name: '길상화',
    birth_date: '1960-03-25',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 한림읍 한림로 102',
    family_memo: '소등 상태 신도',
    role: 'believer',
    parent_code: '33065540',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71081008',
    phone: '010-7108-1008',
    password_pin: '1008',
    name: '임혜숙',
    dharma_name: '청정심',
    birth_date: '1976-07-18',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 애월읍 애월로 77',
    family_memo: '인등 만료 소등',
    role: 'believer',
    parent_code: '53872248',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71091009',
    phone: '010-7109-1009',
    password_pin: '1009',
    name: '송영자',
    dharma_name: '원각행',
    birth_date: '1964-09-09',
    lunar_solar: '음력',
    address: '제주특별자치도 서귀포시 대정읍 하모리 15',
    family_memo: '소등 상태 신도',
    role: 'believer',
    parent_code: '33065540',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },
  {
    temple_id: 'sowonsa',
    code: '71101010',
    phone: '010-7110-1010',
    password_pin: '1010',
    name: '윤미경',
    dharma_name: '보리심',
    birth_date: '1969-11-28',
    lunar_solar: '음력',
    address: '제주특별자치도 제주시 조천읍 조천리 201',
    family_memo: '소등 상태 신도',
    role: 'believer',
    parent_code: '33065540',
    merit_count: 0,
    believers_count: 0,
    wipae_count: 0,
    extra_data: { lantern_status: 'off' }
  },

]

// 하위 호환용 INITIAL_AGENTS 별칭
export const INITIAL_AGENTS = INITIAL_MEMBERS

// 초기 신도 축원 데이터
export const INITIAL_PRAYERS = [
  // ==================== 🪔 [테스트용] 만료(소등)된 과거 소원등/인등 기록 ====================
  {
    id: 'p-expired-01',
    member_code: '71011001',
    believer_name: '박명순 (보현심)',
    believer_phone: '010-7101-1001',
    agent_code: '33065540',
    wish_category: '대웅전 1년 인등',
    wish_text: '온 가족 무병장수하고 모든 일 순조롭기를 발원합니다.',
    status: 'completed',
    duration_days: 365,
    prayed_at: '기간 만료 (소등)',
    created_at: '2025-01-15 09:00',
  },
  {
    id: 'p-expired-02',
    member_code: '71021002',
    believer_name: '이정숙 (대원행)',
    believer_phone: '010-7102-1002',
    agent_code: '33065540',
    wish_category: '100일 특별기도',
    wish_text: '사업이 날로 번창하고 재물과 복덕이 가득하기를 발원합니다.',
    status: 'completed',
    duration_days: 100,
    prayed_at: '기간 만료 (소등)',
    created_at: '2025-05-10 10:00',
  },
  {
    id: 'p-expired-03',
    member_code: '71031003',
    believer_name: '최영희 (자비화)',
    believer_phone: '010-7103-1003',
    agent_code: '53872248',
    wish_category: '소원성취 특별등',
    wish_text: '자녀 취업과 시험 합격을 지심귀명례합니다.',
    status: 'completed',
    duration_days: 30,
    prayed_at: '기간 만료 (소등)',
    created_at: '2025-08-01 11:00',
  },
  {
    id: 'p-101',
    member_code: '82341088',
    believer_name: '이정숙 (무량화)',
    believer_phone: '010-8234-1088',
    agent_code: '52148821',
    wish_category: '가족건강',
    wish_text: '우리 가족 올 한 해 무병장수하고 마음 평안하기를 발원합니다.',
    status: 'prayed',
    prayed_at: '오전 10:30 사시예불 축원완료',
    created_at: '2026-10-20 08:15',
  },
  {
    id: 'p-104',
    member_code: '45102910',
    believer_name: '최민준 (법우)',
    believer_phone: '010-4510-2910',
    agent_code: '52148821',
    wish_category: '사업번창',
    wish_text: '새로 시작하는 제주 사업장이 순조롭게 번창하길 기도합니다.',
    status: 'prayed',
    prayed_at: '오전 10:30 사시예불 축원완료',
    created_at: '2026-10-20 07:50',
  },
  {
    id: 'p-105',
    member_code: '77123490',
    believer_name: '강순덕 (자비심)',
    believer_phone: '010-7712-3490',
    agent_code: '52148821',
    wish_category: '마음평안/소원성취',
    wish_text: '자녀들 하는 일마다 막힘없이 풀리고 가정에 웃음이 가득하길 발원합니다.',
    status: 'prayed',
    prayed_at: '오전 10:30 사시예불 축원완료',
    created_at: '2026-10-19 19:30',
  },
  {
    id: 'p-102',
    member_code: '33217745',
    believer_name: '박성훈 (청산)',
    believer_phone: '010-3321-7745',
    agent_code: '52148821',
    wish_category: '생전예수재(황금위패)',
    wish_text: '부모님 생전예수재 황금위패 봉안으로 건강과 복덕을 발원합니다.',
    status: 'completed',
    prayed_at: '위패전 명당 봉안 및 축원중',
    created_at: '2026-10-19 14:20',
  },
  {
    id: 'p-103',
    member_code: '91204412',
    believer_name: '김영희 (보현행)',
    believer_phone: '010-9120-4412',
    agent_code: '88321920',
    wish_category: '조상영구위패(흑색)',
    prayer_type: 'wipae',
    duration_days: null,
    wish_text: '선망 부모님 극락왕생을 발원하며 소원사 위패전에 영구 봉안 희망합니다.',
    status: 'consulting',
    prayed_at: '종무소 봉안 상담 예약됨',
    created_at: '2026-10-18 16:40',
  },
  {
    id: 'p-106',
    temple_id: 'sowonsa',
    member_code: '82341088',
    believer_name: '이정숙 (무량화)',
    believer_phone: '010-8234-1088',
    agent_code: '53872248',
    wish_category: '대웅전 1년 인등(가족등)',
    prayer_type: 'indeung_1yr',
    duration_days: 365,
    start_date: '2026-10-01',
    end_date: '2027-09-30',
    family_members_count: 3,
    wish_text: '대웅전 부처님 전에 1년 가족 인등을 정성껏 밝히오니, 온 가족 무병장수와 사업번창을 발원합니다.',
    status: 'prayed',
    prayed_at: '대웅전 1년 인등 점등 및 365일 사시예불 축원중',
    created_at: '2026-10-01 09:00',
  },
  {
    id: 'p-107',
    temple_id: 'sowonsa',
    member_code: '77123301',
    believer_name: '강무량 (무량수)',
    believer_phone: '010-7712-3301',
    agent_code: '33065540',
    wish_category: '100일 소원성취 특별기도',
    prayer_type: 'prayer_100d',
    duration_days: 100,
    start_date: '2026-10-15',
    end_date: '2027-01-22',
    family_members_count: 1,
    wish_text: '자녀 대입 수능 고득점 및 원하는 대학 원만 합격을 지심으로 발원합니다.',
    status: 'prayed',
    prayed_at: '대웅전 100일 특별기도 입재 (D-87일 정진중)',
    created_at: '2026-10-15 10:00',
  },
]

// 초기 위패 봉안 및 수당 정산 내역
export const INITIAL_SETTLEMENTS = [
  {
    id: 's-201',
    believer_name: '박성훈 (청산)',
    item_name: '생전예수재 황금위패 (1기)',
    total_amount: 2000000,
    agent_1st_code: '52148821',
    agent_1st_name: '김연화(연화심) 포교위원장',
    agent_2nd_code: '55570267',
    agent_2nd_name: '양영문 회장',
    agent_3rd_code: null,
    agent_3rd_name: '-',
    payment_status: 'settled',
    created_at: '2026-10-19',
  },
  {
    id: 's-202',
    believer_name: '강동원 (법우)',
    item_name: '조상 영가 흑색 영구위패 (1기)',
    total_amount: 2000000,
    agent_1st_code: '91010002',
    agent_1st_name: '이진우(진각심) 포교위원',
    agent_2nd_code: '53872248',
    agent_2nd_name: '유광수 포교위원장',
    agent_3rd_code: '55570267',
    agent_3rd_name: '양영문 회장',
    payment_status: 'confirmed',
    created_at: '2026-10-17',
  },
  {
    id: 's-203',
    believer_name: '오순자 (자비화)',
    item_name: '조상 영가 부부 영구위패 (2기)',
    total_amount: 4000000,
    agent_1st_code: '53872248',
    agent_1st_name: '유광수 포교위원장',
    agent_2nd_code: '55570267',
    agent_2nd_name: '양영문 회장',
    agent_3rd_code: null,
    agent_3rd_name: '-',
    payment_status: 'settled',
    created_at: '2026-10-14',
  },
]

// 초기 도량 방문 & 차담·사찰 공양(식사) 사전 예약 데이터
export const INITIAL_VISITS = [
  {
    id: 'v-301',
    member_code: '82341088',
    visitor_name: '이정숙 (무량화)',
    visitor_phone: '010-8234-1088',
    agent_code: '52148821',
    visit_date: '2026-10-22',
    visit_time: '오전 11:30 (점심 공양 및 차담)',
    headcount: 2,
    visit_purpose: '따뜻한 차 & 사찰 공양(식사) 대접 예약',
    memo: '남편과 함께 대웅전 참배 후 점심 공양 올리고 싶습니다.',
    status: 'confirmed',
    created_at: '오늘 오전 09:30',
  },
  {
    id: 'v-302',
    member_code: '33217745',
    visitor_name: '박성훈 (청산)',
    visitor_phone: '010-3321-7745',
    agent_code: '52148821',
    visit_date: '2026-10-23',
    visit_time: '오후 02:00 (오후 차담 및 위패전 참배)',
    headcount: 3,
    visit_purpose: '생전예수재 황금위패 봉안 방문 상담',
    memo: '어머님 모시고 위패전 직접 둘러보고 차 한 잔 나누고 싶습니다.',
    status: 'reserved',
    created_at: '어제 오후 04:15',
  },
]

