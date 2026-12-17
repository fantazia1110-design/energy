-- Separate control-plane database only. Operational ERP data remains in tenant databases.
CREATE TABLE central_tenants (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 48),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  status text NOT NULL DEFAULT 'provisioning' CHECK (status IN ('provisioning', 'active', 'suspended', 'failed')),
  -- Reference to an external secret, never a database URL or password.
  database_secret_ref text NOT NULL UNIQUE CHECK (length(trim(database_secret_ref)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE central_plans (
  id uuid PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  billing_interval text NOT NULL CHECK (billing_interval IN ('monthly', 'annual', 'lifetime')),
  seat_limit integer NOT NULL CHECK (seat_limit > 0),
  price numeric(18,4) NOT NULL CHECK (price >= 0),
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE central_subscriptions (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES central_tenants(id),
  plan_id uuid NOT NULL REFERENCES central_plans(id),
  status text NOT NULL CHECK (status IN ('pending', 'active', 'suspended', 'expired', 'cancelled')),
  seat_limit integer NOT NULL CHECK (seat_limit > 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at > starts_at)
);
CREATE UNIQUE INDEX central_subscriptions_one_current ON central_subscriptions (tenant_id)
  WHERE status IN ('pending', 'active', 'suspended');
CREATE TABLE central_audit_events (
  id uuid PRIMARY KEY,
  tenant_id uuid REFERENCES central_tenants(id),
  actor_id text,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX central_audit_events_tenant_time ON central_audit_events (tenant_id, created_at DESC);
