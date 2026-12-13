-- 제주 소원사 관리자 무료 웹 푸시(Web Push) 구독 기기 저장 테이블
-- Supabase Dashboard > SQL Editor에 붙여넣고 [Run]을 클릭해 주세요.

CREATE TABLE IF NOT EXISTS admin_push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  temple_id VARCHAR(50) NOT NULL DEFAULT 'sowonsa',
  member_code VARCHAR(20),
  member_name VARCHAR(100),
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_push_temple
  ON admin_push_subscriptions(temple_id);

ALTER TABLE admin_push_subscriptions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'admin_push_subscriptions' AND policyname = 'allow_all_admin_push_subscriptions'
  ) THEN
    CREATE POLICY allow_all_admin_push_subscriptions
      ON admin_push_subscriptions
      FOR ALL
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;
