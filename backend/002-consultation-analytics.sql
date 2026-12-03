-- Reference migration; not deployed. Run after schema.sql only in approved private database.
BEGIN;
CREATE TABLE inquiry_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 inquiry_id uuid NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
 administrator_id text NOT NULL CHECK (char_length(administrator_id) BETWEEN 1 AND 160),
 previous_status text CHECK (previous_status IN ('new','consulting','confirmed','closed')),
 status text NOT NULL CHECK (status IN ('new','consulting','confirmed','closed')),
 note text NOT NULL DEFAULT '' CHECK (char_length(note)<=1000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inquiry_history_idx ON inquiry_history(inquiry_id,created_at DESC);
ALTER TABLE inquiry_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON inquiry_history FROM PUBLIC;
-- Aggregated only. No IP, cookie ID, name, email, full referrer URL or raw events in these tables.
CREATE TABLE daily_analytics (
 day date PRIMARY KEY,
 visits bigint NOT NULL CHECK (visits>=0),
 pageviews bigint NOT NULL CHECK (pageviews>=0),
 unique_visitors bigint CHECK (unique_visitors>=0)
);
CREATE TABLE daily_analytics_sources (
 day date NOT NULL REFERENCES daily_analytics(day) ON DELETE CASCADE,
 source text NOT NULL CHECK (char_length(source) BETWEEN 1 AND 100),
 visits bigint NOT NULL CHECK (visits>=0),
 PRIMARY KEY(day,source)
);
ALTER TABLE daily_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_analytics_sources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON daily_analytics,daily_analytics_sources FROM PUBLIC;
COMMIT;
