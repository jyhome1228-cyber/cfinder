-- Reference migration only. Do not run until approved backend and retention policy are in place.
BEGIN;
CREATE TABLE daily_events (
 day date NOT NULL,
 event text NOT NULL CHECK (event IN ('report_preview','report_open','report_download','inquiry_click','inquiry_draft_prepared','inquiry_mail_app_opened','type_open')),
 page text NOT NULL CHECK (page IN ('home','report','adoption')),
 count bigint NOT NULL DEFAULT 0 CHECK (count>=0),
 PRIMARY KEY(day,event,page)
);
CREATE TABLE content_drafts (
 key text PRIMARY KEY CHECK (key IN ('programs','research','announcement')),
 draft text NOT NULL DEFAULT '' CHECK (char_length(draft)<=4000),
 version uuid NOT NULL DEFAULT gen_random_uuid(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by text NOT NULL
);
ALTER TABLE daily_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON daily_events,content_drafts FROM PUBLIC;
COMMIT;
