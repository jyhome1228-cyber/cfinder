BEGIN;
CREATE TABLE admin_oidc_flows (
  browser_hash text PRIMARY KEY,
  state text NOT NULL,
  nonce text NOT NULL,
  verifier text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX admin_oidc_flows_expiry ON admin_oidc_flows (expires_at);

CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY,
  issuer text NOT NULL,
  subject text NOT NULL,
  acr text NOT NULL,
  email text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX admin_sessions_expiry ON admin_sessions (expires_at);
ALTER TABLE admin_oidc_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON admin_oidc_flows, admin_sessions FROM PUBLIC;
COMMIT;
