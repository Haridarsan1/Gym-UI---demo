-- Runs once, when the volume is first created, as the Postgres superuser. Local development only: the passwords here are not secrets.
--
-- ember_owner owns the tables and runs migrations; it has BYPASSRLS so migrations, test seeding and the two SECURITY DEFINER lookups can see across
-- gyms. ember_app is what the server connects as: it owns nothing and has no BYPASSRLS, so row-level security applies to every query it makes.
CREATE ROLE ember_owner LOGIN PASSWORD 'ember_owner_dev' NOSUPERUSER NOCREATEROLE BYPASSRLS;
CREATE ROLE ember_app LOGIN PASSWORD 'ember_app_dev' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

CREATE DATABASE ember OWNER ember_owner;
CREATE DATABASE ember_test OWNER ember_owner;

-- Nobody but the owner may create objects in the public schema (the migration grants ember_app USAGE).
\connect ember
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
\connect ember_test
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
