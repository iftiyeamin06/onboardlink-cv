-- OnboardLink V1 schema. Run once on your Postgres (Render/Supabase/Neon), then seed.sql.

CREATE TABLE IF NOT EXISTS agencies (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  contact_email TEXT,                          -- where submission notifications go
  logo_url     TEXT,
  accent_color TEXT NOT NULL DEFAULT '#111827',
  read_token   TEXT NOT NULL UNIQUE,          -- magic-link token for /a/:read_token (Session 5)
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,              -- bcrypt hash, never plaintext
  role          TEXT NOT NULL DEFAULT 'admin'
                CHECK (role IN ('admin', 'agency_owner')),
  agency_id     INT REFERENCES agencies(id) ON DELETE SET NULL, -- null for platform admin
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS onboarding_pages (
  id          SERIAL PRIMARY KEY,
  agency_id   INT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_email TEXT,
  token       TEXT NOT NULL UNIQUE,           -- unguessable per-client token for /w/:token
  status      TEXT NOT NULL DEFAULT 'sent'
              CHECK (status IN ('sent', 'in_progress', 'submitted', 'complete')),
  steps_json  JSONB NOT NULL DEFAULT '[]',    -- [{ title, type, required, help?, url? }]
  deposit_url TEXT,                           -- agency's own Stripe/Lemon payment link
  drive_url   TEXT,                           -- agency's Drive folder link for this client
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS submissions (
  id           SERIAL PRIMARY KEY,
  page_id      INT NOT NULL REFERENCES onboarding_pages(id) ON DELETE CASCADE,
  answers_json JSONB NOT NULL DEFAULT '{}',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Outbox: business writes insert a job row in the same flow; a worker sends later.
-- If the process dies between submit and send, the pending row survives and is retried.
CREATE TABLE IF NOT EXISTS email_jobs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type       VARCHAR(50) NOT NULL,            -- e.g. 'new_submission'
  payload    JSONB NOT NULL DEFAULT '{}',     -- { to, clientName, pageId }
  status     VARCHAR(20) NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'sent', 'failed')),
  attempts   INT NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_jobs_pending
  ON email_jobs(created_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_pages_agency ON onboarding_pages(agency_id);
CREATE INDEX IF NOT EXISTS idx_submissions_page ON submissions(page_id);
