-- Platform seat allocation only; user records remain in each tenant database.
CREATE TABLE central_licensed_seats (
  tenant_id uuid NOT NULL REFERENCES central_tenants(id),
  user_id uuid NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, user_id)
);
