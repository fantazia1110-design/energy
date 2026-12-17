-- Tenant sessions live in the control plane, with tokens stored only as hashes.
CREATE TABLE central_tenant_sessions (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, user_id) REFERENCES central_licensed_seats(tenant_id, user_id) ON DELETE CASCADE
);
CREATE INDEX central_tenant_sessions_tenant_user ON central_tenant_sessions (tenant_id, user_id);
