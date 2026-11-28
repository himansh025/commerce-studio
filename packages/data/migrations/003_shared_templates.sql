CREATE TABLE shared_template (
  workspace_id uuid NOT NULL REFERENCES workspace(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  document jsonb NOT NULL,
  PRIMARY KEY (workspace_id,id),
  UNIQUE (workspace_id,title)
);
ALTER TABLE page ADD COLUMN shared_template_id uuid;
ALTER TABLE page ADD FOREIGN KEY (workspace_id,shared_template_id)
  REFERENCES shared_template(workspace_id,id);
CREATE INDEX page_shared_template ON page (workspace_id,shared_template_id)
  WHERE shared_template_id IS NOT NULL AND archived_at IS NULL;
