BEGIN;
ALTER TABLE content_drafts ADD COLUMN published text, ADD COLUMN published_at timestamptz, ADD COLUMN published_by text;
GRANT SELECT(published,published_at),UPDATE(published,published_at,published_by) ON content_drafts TO cfinder_admin_runtime;
COMMIT;
