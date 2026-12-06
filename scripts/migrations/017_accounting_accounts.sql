-- 017_accounting_accounts.sql
-- شجرة الحسابات (المرحلة 1 من المحاسبة): جدول واحد فقط، إضافي وآمن للتنفيذ المتكرر.
-- لا يلمس أي جدول قائم. الأرصدة نفسها مش متخزنة هنا — بتتحسب من الـsubledger
-- (customers.balance و suppliers.balance) لحد ما القيود تبدأ في المرحلة 2.

CREATE TABLE IF NOT EXISTS accounts (
  id              uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid          REFERENCES organizations(id),
  parent_id       uuid,
  code            varchar(20)   NOT NULL,
  name            jsonb         NOT NULL,
  type            varchar(20)   NOT NULL,
  normal_balance  varchar(6)    NOT NULL,
  is_postable     boolean       NOT NULL DEFAULT true,
  is_system       boolean       NOT NULL DEFAULT false,
  system_key      varchar(40),
  category_id     uuid          REFERENCES categories(id),
  sort_order      integer       DEFAULT 0,
  is_active       boolean       NOT NULL DEFAULT true,
  created_at      timestamptz   NOT NULL DEFAULT now(),
  updated_at      timestamptz   NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE accounts ADD CONSTRAINT accounts_parent_fk FOREIGN KEY (parent_id) REFERENCES accounts(id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS accounts_code_uq ON accounts(code);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_system_key_uq ON accounts(system_key) WHERE system_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS accounts_parent_idx ON accounts(parent_id);
