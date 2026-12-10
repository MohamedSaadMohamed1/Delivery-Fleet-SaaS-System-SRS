-- Asateel Fleet ERP — Strict PostgreSQL Row-Level Security (RLS) Policy Setup
-- Enforces Multi-Tenant isolation directly inside PostgreSQL for the non-superuser `asateel_app` role.

GRANT USAGE ON SCHEMA public TO asateel_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO asateel_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO asateel_app;

-- Tenants table: accessible for own tenant OR during explicit auth_bypass (login/register)
ALTER TABLE "tenants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tenants" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_self_isolation ON "tenants";
CREATE POLICY tenant_self_isolation ON "tenants"
  FOR ALL TO asateel_app
  USING (
    current_setting('app.auth_bypass', true) = 'true'
    OR id = current_setting('app.current_tenant', true)
  )
  WITH CHECK (
    current_setting('app.auth_bypass', true) = 'true'
    OR id = current_setting('app.current_tenant', true)
  );

-- Users & RefreshTokens: own tenant OR explicit auth_bypass during login/register/refresh
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_tenant_isolation ON "users";
CREATE POLICY users_tenant_isolation ON "users"
  FOR ALL TO asateel_app
  USING (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  )
  WITH CHECK (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  );

ALTER TABLE "refresh_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "refresh_tokens" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS refresh_tokens_tenant_isolation ON "refresh_tokens";
CREATE POLICY refresh_tokens_tenant_isolation ON "refresh_tokens"
  FOR ALL TO asateel_app
  USING (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  )
  WITH CHECK (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  );

ALTER TABLE "driver_refresh_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "driver_refresh_tokens" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS driver_refresh_tokens_tenant_isolation ON "driver_refresh_tokens";
CREATE POLICY driver_refresh_tokens_tenant_isolation ON "driver_refresh_tokens"
  FOR ALL TO asateel_app
  USING (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  )
  WITH CHECK (
    current_setting('app.auth_bypass', true) = 'true'
    OR tenant_id = current_setting('app.current_tenant', true)
  );

-- Strict Tenant-Only RLS on all 13 operational tables (ZERO bypass allowed!)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'drivers',
    'vehicles',
    'delivery_partners',
    'partner_contracts',
    'partner_import_templates',
    'vehicle_custody_logs',
    'traffic_violations',
    'sheet_processing_queues',
    'driver_paystubs',
    'ledger_entries',
    'driver_trips',
    'trip_breadcrumbs',
    'idempotency_records',
    'fleet_policies',
    'fleet_equipment',
    'maintenance_work_orders',
    'fleet_incidents',
    'driver_deduction_plans'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I FOR ALL TO asateel_app USING (tenant_id = current_setting(''app.current_tenant'', true)) WITH CHECK (tenant_id = current_setting(''app.current_tenant'', true));',
      tbl
    );
  END LOOP;
END
$$;

-- Narrow SECURITY DEFINER lookup ONLY for Mobile Driver App login (keeps `drivers` table 100% ZERO-bypass RLS)
CREATE OR REPLACE FUNCTION lookup_driver_for_login(p_identifier TEXT)
RETURNS TABLE(id TEXT, tenant_id TEXT, full_name TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id, d.tenant_id, d.full_name
  FROM "drivers" d
  WHERE LOWER(TRIM(d.id)) = LOWER(TRIM(p_identifier))
     OR TRIM(d.national_id_iqama) = TRIM(p_identifier)
     OR TRIM(d.phone) = TRIM(p_identifier)
     OR (
       LENGTH(REGEXP_REPLACE(p_identifier, '[^0-9]', '', 'g')) >= 9
       AND RIGHT(REGEXP_REPLACE(d.phone, '[^0-9]', '', 'g'), 9) = RIGHT(REGEXP_REPLACE(p_identifier, '[^0-9]', '', 'g'), 9)
     )
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION lookup_driver_for_login(TEXT) TO asateel_app;

