-- ============================================================================
-- 제주 소원사 모바일 법당 members(신도장부) 테이블 v2 정식 스키마 고도화 SQL
-- 작성일: 2026-12-01
-- 목적: 권한(admin_level) / 직책(display_title) / 포교계보(role) 완전 분리
--       + CRM/B2B 확장 필드 5종 추가 (기존 62명 데이터 손실 0%)
-- 실행 방법: Supabase Dashboard -> SQL Editor -> New query -> 전체 복붙 후 Run
-- ============================================================================

-- 1. 필수 3개 + 확장 5개 정식 컬럼 추가 (이미 존재하면 안전하게 건너뜀)
ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS admin_level INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS display_title TEXT,
  ADD COLUMN IF NOT EXISTS alimtalk_opt_in BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS believer_grade TEXT DEFAULT '일반',
  ADD COLUMN IF NOT EXISTS admin_memo TEXT,
  ADD COLUMN IF NOT EXISTS gender TEXT;

-- 2. 컬럼 설명 주석 등록
COMMENT ON COLUMN public.members.admin_level IS '관리자 권한 등급 (0: 일반, 3: 현장관제[모바일관제창], 2: 종무소전산[모바일+PC ERP], 1: 최고관리자[전체+등급관리])';
COMMENT ON COLUMN public.members.display_title IS '화면 표시 직책 (비우면 일반 불자님으로 표시, 권한과 완전 독립)';
COMMENT ON COLUMN public.members.alimtalk_opt_in IS '카카오 알림톡 수신 동의 여부 (true: 수신, false: 수신거부)';
COMMENT ON COLUMN public.members.utm_source IS '최초 유입 경로 (youtube_shorts, naver_blog, insta_reels, threads, kakao, direct 등)';
COMMENT ON COLUMN public.members.last_active_at IS '최근 접속 또는 신행 활동 일시';
COMMENT ON COLUMN public.members.believer_grade IS '신도 등급 (일반, 정진신도, 인등봉안, 위패봉안, VIP)';
COMMENT ON COLUMN public.members.admin_memo IS '종무소 내부 전용 비공개 상담 메모 (신도에게 미노출)';
COMMENT ON COLUMN public.members.gender IS '성별 (건명 / 곤명)';

-- 3. 기존 관리자 5명 정식 등급 및 직책 초기 세팅 (하드코딩 제거용 1회 이관)
-- 1등급 (최고 관리자): 김철수 총괄대표, 양영문 회장님
UPDATE public.members
SET admin_level = 1, display_title = '총괄대표'
WHERE code = '33065540';

UPDATE public.members
SET admin_level = 1, display_title = '신도회장'
WHERE code = '55570267';

-- 2등급 (종무소 전산): 양형심 사무장님, 김태관 관리자님
UPDATE public.members
SET admin_level = 2, display_title = '종무소 사무장'
WHERE code = '22662207';

UPDATE public.members
SET admin_level = 2, display_title = '종무소 관리자'
WHERE code = '58337177';

-- 3등급 (현장 관제): 부재웅 님 (일반신도 신분·계보 유지, 직책 없음 -> '부재웅 불자님'으로 표시)
UPDATE public.members
SET admin_level = 3, display_title = NULL, role = 'believer'
WHERE code = '42460142';

-- 4. 반영 결과 확인 쿼리
SELECT code, name, dharma_name, role, admin_level, display_title, alimtalk_opt_in
FROM public.members
WHERE admin_level > 0 OR code IN ('33065540', '55570267', '22662207', '58337177', '42460142')
ORDER BY admin_level ASC, code ASC;
