-- Phase 0.2: جدول system_bootstrap فقط — لا يمس أي جدول قائم أو بيانات
-- هذا الملف يُراجَع بموافقة مستقلة. لا يُشغَّل هنا (تُطبق على bravo_test_db فقط بموافقة منفصلة).

CREATE TABLE IF NOT EXISTS system_bootstrap (
  key                text PRIMARY KEY,  -- 'bootstrapped'
  completed_at       timestamptz NOT NULL DEFAULT now(),
  organization_id    uuid NOT NULL REFERENCES organizations(id),
  CONSTRAINT system_bootstrap_single_key CHECK (key = 'bootstrapped')
);

CREATE UNIQUE INDEX IF NOT EXISTS system_bootstrap_one_per_org
  ON system_bootstrap (organization_id);
