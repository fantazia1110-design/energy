-- Durable onboarding checkpoints. No password or database connection string is stored here.
CREATE TABLE central_tenant_onboarding (
  tenant_id uuid PRIMARY KEY REFERENCES central_tenants(id),
  plan_id uuid NOT NULL REFERENCES central_plans(id),
  subscription_id uuid NOT NULL UNIQUE REFERENCES central_subscriptions(id),
  admin_user_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  admin_email text NOT NULL CHECK (admin_email=lower(trim(admin_email))),
  stage text NOT NULL CHECK (stage IN ('seat_reserved','admin_ready')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
