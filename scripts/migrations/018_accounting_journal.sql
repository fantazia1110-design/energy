-- 018_accounting_journal.sql
-- القيود المزدوجة (المرحلة 2): رأس القيد وسطوره. إضافي وآمن للتنفيذ المتكرر.

CREATE SEQUENCE IF NOT EXISTS journal_entry_seq;

CREATE TABLE IF NOT EXISTS journal_entries (
  id                 uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id    uuid          REFERENCES organizations(id),
  entry_number       varchar(50)   NOT NULL,
  entry_date         timestamptz   NOT NULL DEFAULT now(),
  section            varchar(20),
  source_type        varchar(40)   NOT NULL,
  source_id          uuid,
  description        text,
  status             varchar(20)   NOT NULL DEFAULT 'posted',
  reverses_entry_id  uuid,
  total_debit        decimal(15,2) NOT NULL,
  total_credit       decimal(15,2) NOT NULL,
  created_by         uuid          REFERENCES users(id),
  created_at         timestamptz   NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE journal_entries ADD CONSTRAINT je_rev_fk FOREIGN KEY (reverses_entry_id) REFERENCES journal_entries(id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS je_number_uq ON journal_entries(entry_number);
CREATE UNIQUE INDEX IF NOT EXISTS je_source_uq ON journal_entries(source_type, source_id) WHERE source_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS je_date_idx ON journal_entries(entry_date);

CREATE TABLE IF NOT EXISTS journal_lines (
  id           uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id     uuid          NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  line_no      integer       NOT NULL,
  account_id   uuid          NOT NULL REFERENCES accounts(id),
  debit        decimal(15,2) NOT NULL DEFAULT 0,
  credit       decimal(15,2) NOT NULL DEFAULT 0,
  party_type   varchar(20),
  party_id     uuid,
  section      varchar(20),
  description  text
);

DO $$ BEGIN
  ALTER TABLE journal_lines ADD CONSTRAINT jl_one_side CHECK (debit >= 0 AND credit >= 0 AND (debit = 0 OR credit = 0) AND (debit + credit) > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS jl_entry_idx ON journal_lines(entry_id);
CREATE INDEX IF NOT EXISTS jl_account_idx ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS jl_party_idx ON journal_lines(party_type, party_id);
