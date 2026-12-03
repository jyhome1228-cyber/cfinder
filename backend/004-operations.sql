-- Reference only; not deployed.
BEGIN;
CREATE TABLE site_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 maintenance_enabled boolean NOT NULL DEFAULT true,
 middle_url text NOT NULL DEFAULT '' CHECK(char_length(middle_url)<=2048),
 high_url text NOT NULL DEFAULT '' CHECK(char_length(high_url)<=2048),
 purchase_url text NOT NULL DEFAULT '' CHECK(char_length(purchase_url)<=2048),
 version uuid NOT NULL DEFAULT gen_random_uuid(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by text NOT NULL
);
CREATE TABLE admin_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id text NOT NULL,
 action text NOT NULL CHECK(action IN ('settings_update','inquiry_export','content_draft','consultation_update')),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 record_count integer CHECK(record_count>=0),
 includes_contact boolean
);
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON site_settings,admin_audit FROM PUBLIC;
COMMIT;
