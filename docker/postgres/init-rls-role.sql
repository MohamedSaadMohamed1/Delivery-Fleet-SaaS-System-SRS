-- Dedicated non-superuser application role so PostgreSQL Row-Level Security (RLS) is strictly enforced
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'asateel_app') THEN
    CREATE ROLE asateel_app LOGIN PASSWORD 'AsateelAppRole2026!' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

GRANT CONNECT ON DATABASE asateel_erp TO asateel_app;
GRANT USAGE ON SCHEMA public TO asateel_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO asateel_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO asateel_app;
