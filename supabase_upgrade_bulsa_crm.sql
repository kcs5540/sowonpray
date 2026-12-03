-- ============================================================================
-- 제주 소원사 모바일 관제 센터 불사상담 CRM 고도화 SQL
-- 작성일: 2026-12-03
-- 목적:
--   1) prayers 테이블에 담당자·안내금액·입금자명·재연락예정일 5개 컬럼 추가
--   2) consultation_logs(상담 일지 & 자동 감사 로그) 전용 테이블 신설
--      (추가 전용 Append-Only: 수정/삭제 불가로 책임 소재 영구 보존)
-- 실행 방법: Supabase Dashboard -> SQL Editor -> New query -> 전체 복붙 후 Run
-- ============================================================================

-- 1. prayers 테이블 CRM 확장 컬럼 추가 (기존 데이터 손실 0%)
ALTER TABLE public.prayers
  ADD COLUMN IF NOT EXISTS assigned_to_code TEXT,
  ADD COLUMN IF NOT EXISTS assigned_to_name TEXT,
  ADD COLUMN IF NOT EXISTS promised_amount INTEGER,
  ADD COLUMN IF NOT EXISTS depositor_name TEXT,
  ADD COLUMN IF NOT EXISTS follow_up_date DATE;

COMMENT ON COLUMN public.prayers.assigned_to_code IS '불사상담 담당 관리자 고유코드 (members.code)';
COMMENT ON COLUMN public.prayers.assigned_to_name IS '불사상담 담당 관리자 표시명 (예: 양형심 종무소 사무장)';
COMMENT ON COLUMN public.prayers.promised_amount IS '상담 시 안내한 시주/불사 예정 금액 (원)';
COMMENT ON COLUMN public.prayers.depositor_name IS '실제 통장 입금 예정자명 (신청자와 다를 때 대조용)';
COMMENT ON COLUMN public.prayers.follow_up_date IS '신도 재연락 예정일 (YYYY-MM-DD)';

-- 2. 상담 일지 & 자동 상태변경 감사 로그 테이블 신설
CREATE TABLE IF NOT EXISTS public.consultation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  temple_id TEXT NOT NULL DEFAULT 'sowonsa',
  prayer_id TEXT NOT NULL,
  author_code TEXT,
  author_name TEXT NOT NULL,
  action_type TEXT NOT NULL DEFAULT 'memo', -- 'memo' | 'status_change' | 'assign' | 'payment'
  memo TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consultation_logs_prayer_id
  ON public.consultation_logs (prayer_id, created_at DESC);

COMMENT ON TABLE public.consultation_logs IS '제주 소원사 불사상담 타임라인 일지 및 상태·담당 변경 감사 로그 (수정·삭제 불가)';

-- 3. RLS 활성화 및 Append-Only 정책 (조회·추가만 허용, 수정·삭제 원천 차단)
ALTER TABLE public.consultation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read consultation_logs" ON public.consultation_logs;
CREATE POLICY "Allow read consultation_logs"
  ON public.consultation_logs
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow insert consultation_logs" ON public.consultation_logs;
CREATE POLICY "Allow insert consultation_logs"
  ON public.consultation_logs
  FOR INSERT
  WITH CHECK (true);

-- 4. 반영 확인 쿼리
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'prayers'
  AND column_name IN ('assigned_to_code', 'assigned_to_name', 'promised_amount', 'depositor_name', 'follow_up_date')
ORDER BY column_name;
