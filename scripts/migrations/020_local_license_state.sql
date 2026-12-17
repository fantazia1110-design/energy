-- Local license metadata only. Does not alter company records or seed credentials.
-- Applied only by the operator's migration process; back up data before upgrades.
CREATE TABLE public.bravo_local_installation (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  installation_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bravo_local_licenses (
  license_id uuid PRIMARY KEY,
  installation_id uuid NOT NULL REFERENCES public.bravo_local_installation(installation_id),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  signature text NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bravo_local_license_current (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  license_id uuid NOT NULL REFERENCES public.bravo_local_licenses(license_id)
);
