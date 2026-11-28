ALTER TABLE account ADD COLUMN role text NOT NULL DEFAULT 'owner'
  CHECK (role IN ('owner','publisher','editor','viewer'));
ALTER TABLE account ADD COLUMN disabled_at timestamptz;
CREATE TABLE team_invite (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspace(id),
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('publisher','editor','viewer')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  UNIQUE(workspace_id,email)
);
CREATE TABLE account_recovery (
  account_id uuid PRIMARY KEY REFERENCES account(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE
);
CREATE INDEX account_workspace ON account (workspace_id);
