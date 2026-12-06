-- Phase 0.1: جدول الجلسات فقط (لا يمس users أو organizations أو أي جدول)
-- آمن للتشغيل على قاعدة اختبار معزولة أولًا، وقابل للتطبيق على قاعدة المشروع بموافقة منفصلة.

CREATE TABLE IF NOT EXISTS user_sessions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  session_token     text NOT NULL UNIQUE,   -- SHA-256 hex digest فقط، لا الرمز الخام
  csrf_token        text NOT NULL,
  ip                text,
  user_agent        text,
  expires_at        timestamptz NOT NULL,
  revoked_at        timestamptz,
  last_seen_at      timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_sessions_expiry_after_creation CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS user_sessions_user_idx    ON user_sessions (user_id);
CREATE INDEX IF NOT EXISTS user_sessions_org_idx     ON user_sessions (organization_id);
CREATE INDEX IF NOT EXISTS user_sessions_expires_idx ON user_sessions (expires_at);
