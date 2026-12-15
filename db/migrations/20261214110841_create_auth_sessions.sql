-- migrate:up
CREATE TABLE auth_sessions (
  id             text        PRIMARY KEY,
  user_id        uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL,
  expires_at     timestamptz NOT NULL,
  last_active_at timestamptz NOT NULL,
  mfa            text,
  metadata       jsonb,

  CONSTRAINT auth_sessions_mfa_check
    CHECK (mfa IS NULL OR mfa IN ('pending', 'verified')),

  CONSTRAINT auth_sessions_expiry_check
    CHECK (expires_at > created_at)
);

CREATE INDEX auth_sessions_user_id_idx
  ON auth_sessions (user_id);

CREATE INDEX auth_sessions_expires_at_idx
  ON auth_sessions (expires_at);

-- migrate:down
DROP TABLE auth_sessions;