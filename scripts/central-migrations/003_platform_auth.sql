-- Platform operators are distinct from all tenant users.
CREATE TABLE central_admins (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE central_admin_sessions (
  id uuid PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES central_admins(id),
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX central_admin_sessions_admin ON central_admin_sessions(admin_id);
CREATE TABLE central_auth_attempts (
  bucket_key char(64) PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts >= 1),
  window_start timestamptz NOT NULL DEFAULT now()
);
