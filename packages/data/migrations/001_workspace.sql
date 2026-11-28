CREATE TABLE workspace (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  live_release uuid,
  generation integer NOT NULL DEFAULT 0
);
CREATE TABLE account (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspace(id),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL
);
CREATE TABLE studio_session (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES account(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE login_attempt (
  email_hash text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX studio_session_expiry ON studio_session (expires_at);
CREATE INDEX login_attempt_expiry ON login_attempt (expires_at);
CREATE TABLE page (
  workspace_id uuid NOT NULL REFERENCES workspace(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  template text NOT NULL CHECK (template IN ('sample','hero','blank')),
  latest_revision uuid NOT NULL,
  archived_at timestamptz,
  PRIMARY KEY (workspace_id,id)
);
CREATE UNIQUE INDEX active_page_slug ON page (workspace_id,slug) WHERE archived_at IS NULL;
CREATE TABLE draft_revision (
  workspace_id uuid NOT NULL,
  page_id uuid NOT NULL,
  id uuid NOT NULL,
  document jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id,page_id,id),
  FOREIGN KEY (workspace_id,page_id) REFERENCES page(workspace_id,id)
);
ALTER TABLE page ADD CONSTRAINT page_latest_revision FOREIGN KEY (workspace_id,id,latest_revision)
  REFERENCES draft_revision(workspace_id,page_id,id) DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE release (
  workspace_id uuid NOT NULL REFERENCES workspace(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id,id)
);
CREATE TABLE release_route (
  workspace_id uuid NOT NULL,
  release_id uuid NOT NULL,
  slug text NOT NULL,
  title text NOT NULL,
  page_id uuid NOT NULL,
  draft_id uuid NOT NULL,
  PRIMARY KEY (workspace_id,release_id,slug),
  FOREIGN KEY (workspace_id,release_id) REFERENCES release(workspace_id,id),
  FOREIGN KEY (workspace_id,page_id,draft_id) REFERENCES draft_revision(workspace_id,page_id,id)
);
ALTER TABLE workspace ADD FOREIGN KEY (id,live_release) REFERENCES release(workspace_id,id);
