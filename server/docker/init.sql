-- Runs once, when the volume is first created, as the Postgres superuser. Local development only: the passwords here are not secrets.
--
-- ember_owner owns the tables and runs migrations. ember_app is what the server connects as: it does not own anything and has no BYPASSRLS,
-- so row-level security applies to every query it makes. Superusers and table owners skip RLS unless it is forced, which is why the two
-- roles are separate.
CREATE ROLE ember_owner LOGIN PASSWORD 'ember_owner_dev' NOSUPERUSER NOCREATEROLE NOBYPASSRLS;
CREATE ROLE ember_app LOGIN PASSWORD 'ember_app_dev' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

CREATE DATABASE ember OWNER ember_owner;
CREATE DATABASE ember_test OWNER ember_owner;

-- Nobody but the owner may create objects in the public schema.
\connect ember
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO ember_app;
\connect ember_test
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO ember_app;
