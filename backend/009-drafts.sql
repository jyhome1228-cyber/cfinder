BEGIN;
INSERT INTO content_drafts(key,updated_by) VALUES ('programs','setup'),('research','setup'),('announcement','setup') ON CONFLICT(key) DO NOTHING;
GRANT SELECT(key,draft,version,updated_at),UPDATE(draft,version,updated_at,updated_by) ON content_drafts TO cfinder_admin_runtime;
CREATE POLICY draft_read ON content_drafts FOR SELECT TO cfinder_admin_runtime USING(true);
CREATE POLICY draft_write ON content_drafts FOR UPDATE TO cfinder_admin_runtime USING(true) WITH CHECK(true);
COMMIT;
