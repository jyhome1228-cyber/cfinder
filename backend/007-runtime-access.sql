-- Optional private database setup. Apply as migration owner after 001–006.
-- A database administrator first creates a dedicated group:
--   CREATE ROLE cfinder_admin_runtime NOLOGIN;
-- Grant membership only to the dedicated, non-owner private API login:
--   GRANT cfinder_admin_runtime TO <private_api_login>;
-- The login should inherit the group and have no administrative privileges.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
     WHERE rolname = 'cfinder_admin_runtime'
       AND NOT (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreatedb OR rolcreaterole OR rolreplication)
  ) THEN
    RAISE EXCEPTION 'Create the dedicated unprivileged NOLOGIN role cfinder_admin_runtime first';
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO cfinder_admin_runtime;

GRANT SELECT (singleton, maintenance_enabled, middle_url, high_url, purchase_url, version),
      UPDATE (maintenance_enabled, middle_url, high_url, purchase_url, version, updated_at, updated_by)
   ON public.site_settings TO cfinder_admin_runtime;
DROP POLICY IF EXISTS cfinder_runtime_read ON public.site_settings;
CREATE POLICY cfinder_runtime_read ON public.site_settings
  FOR SELECT TO cfinder_admin_runtime USING (singleton);
DROP POLICY IF EXISTS cfinder_runtime_update ON public.site_settings;
CREATE POLICY cfinder_runtime_update ON public.site_settings
  FOR UPDATE TO cfinder_admin_runtime USING (singleton) WITH CHECK (singleton);

GRANT SELECT (id, created_at, role, name, school, grade, count, status, email, phone)
   ON public.inquiries TO cfinder_admin_runtime;
DROP POLICY IF EXISTS cfinder_runtime_read ON public.inquiries;
CREATE POLICY cfinder_runtime_read ON public.inquiries
  FOR SELECT TO cfinder_admin_runtime USING (true);

GRANT INSERT (actor_id, action, record_count, includes_contact)
   ON public.admin_audit TO cfinder_admin_runtime;
DROP POLICY IF EXISTS cfinder_runtime_append ON public.admin_audit;
CREATE POLICY cfinder_runtime_append ON public.admin_audit
  FOR INSERT TO cfinder_admin_runtime WITH CHECK (action IN ('settings_update', 'inquiry_export'));

GRANT SELECT, INSERT, DELETE ON public.admin_oidc_flows, public.admin_sessions TO cfinder_admin_runtime;
DROP POLICY IF EXISTS cfinder_runtime_read ON public.admin_oidc_flows;
CREATE POLICY cfinder_runtime_read ON public.admin_oidc_flows
  FOR SELECT TO cfinder_admin_runtime USING (true);
DROP POLICY IF EXISTS cfinder_runtime_insert ON public.admin_oidc_flows;
CREATE POLICY cfinder_runtime_insert ON public.admin_oidc_flows
  FOR INSERT TO cfinder_admin_runtime WITH CHECK (true);
DROP POLICY IF EXISTS cfinder_runtime_delete ON public.admin_oidc_flows;
CREATE POLICY cfinder_runtime_delete ON public.admin_oidc_flows
  FOR DELETE TO cfinder_admin_runtime USING (true);

DROP POLICY IF EXISTS cfinder_runtime_read ON public.admin_sessions;
CREATE POLICY cfinder_runtime_read ON public.admin_sessions
  FOR SELECT TO cfinder_admin_runtime USING (true);
DROP POLICY IF EXISTS cfinder_runtime_insert ON public.admin_sessions;
CREATE POLICY cfinder_runtime_insert ON public.admin_sessions
  FOR INSERT TO cfinder_admin_runtime WITH CHECK (true);
DROP POLICY IF EXISTS cfinder_runtime_delete ON public.admin_sessions;
CREATE POLICY cfinder_runtime_delete ON public.admin_sessions
  FOR DELETE TO cfinder_admin_runtime USING (true);
COMMIT;
