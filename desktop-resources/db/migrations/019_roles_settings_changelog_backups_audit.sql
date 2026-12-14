-- ============================================================
-- 019 — جداول مطلوبة في src/db/schema.ts ولم تكن موجودة في الهجرات:
--   roles · settings_changelog · exchange_rate_history · backups · central_audit_logs
--   + العمود users.role_key (بدونه تسجيل الدخول يفشل: column "role_key" does not exist)
-- كله IF NOT EXISTS ⇒ آمن للتكرار على أي قاعدة قائمة.
-- ============================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS role_key varchar(40);

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  key varchar(40) NOT NULL,
  name jsonb NOT NULL,
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings_changelog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  user_id uuid REFERENCES users(id),
  engine varchar(40) NOT NULL,
  setting_key varchar(80) NOT NULL,
  label_ar varchar(160),
  old_value jsonb,
  new_value jsonb,
  actor varchar(160),
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS exchange_rate_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  code varchar(10) NOT NULL,
  rate decimal(20, 6) NOT NULL,
  usd_rate decimal(20, 6),
  base varchar(10) NOT NULL DEFAULT 'USD',
  source varchar(40) NOT NULL DEFAULT 'manual',
  captured_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  created_by uuid REFERENCES users(id),
  label varchar(160),
  kind varchar(30) NOT NULL DEFAULT 'manual',
  cipher varchar(40) NOT NULL DEFAULT 'aes-256-gcm',
  checksum varchar(128),
  size_bytes integer NOT NULL DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'pending',
  payload text,
  created_at timestamp NOT NULL DEFAULT now(),
  verified_at timestamp
);

CREATE TABLE IF NOT EXISTS central_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  user_id uuid REFERENCES users(id),
  action varchar(60) NOT NULL,
  target varchar(160),
  detail jsonb,
  ip_address varchar(60),
  created_at timestamp NOT NULL DEFAULT now()
);
