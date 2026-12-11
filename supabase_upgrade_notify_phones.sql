-- 제주 소원사(및 멀티테넌트 사찰) 신규회원 문자(SMS) 알림 수신 번호 관리 컬럼 추가
-- Supabase Dashboard > SQL Editor에 붙여넣고 [Run]을 클릭해 주세요.

ALTER TABLE temples
  ADD COLUMN IF NOT EXISTS new_member_notify_phones TEXT DEFAULT '010-4912-1083',
  ADD COLUMN IF NOT EXISTS new_member_notify_enabled BOOLEAN DEFAULT TRUE;

UPDATE temples
SET
  new_member_notify_phones = COALESCE(NULLIF(TRIM(new_member_notify_phones), ''), '010-4912-1083'),
  new_member_notify_enabled = COALESCE(new_member_notify_enabled, TRUE)
WHERE id = 'sowonsa';
