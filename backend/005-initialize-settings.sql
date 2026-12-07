-- Run after 004-operations.sql. Existing operator settings take precedence.
BEGIN;
INSERT INTO site_settings (singleton, updated_by)
VALUES (true, 'migration')
ON CONFLICT (singleton) DO NOTHING;
COMMIT;
