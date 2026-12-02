-- Row-level security, grants and the two cross-gym lookups. Hand-written: Drizzle does not generate any of this.
--
-- Every request runs in a transaction that begins with  select set_config('app.gym_id', '<gym>', true)  (the bound-parameter form of SET LOCAL),
-- as the role `ember_app`. A table's policy compares its gym_id with that setting. With no setting (null) or another gym's id, no row matches:
-- nothing is read, and a write is refused by WITH CHECK. ember_app owns nothing and has no BYPASSRLS, so it cannot switch this off.
--
-- ember_owner owns the tables and runs migrations. It has BYPASSRLS (docker/init.sql), which is what lets migrations, test seeding and the two
-- SECURITY DEFINER functions below see across gyms. The server never connects as ember_owner for a request.

GRANT USAGE ON SCHEMA public TO ember_app;
--> statement-breakpoint

DO $$
DECLARE
  t text;
  cur text := $c$nullif(current_setting('app.gym_id', true), '')$c$;
BEGIN
  -- Tables that belong to one gym and may be read, inserted and updated by the app.
  FOREACH t IN ARRAY ARRAY[
    'branches', 'staff_roles', 'gym_policies', 'members', 'consents', 'trainer_assignments', 'memberships', 'invoices', 'payments',
    'check_ins', 'bookings', 'email_log', 'class_series', 'classes', 'waitlist_entries', 'leads', 'lead_events',
    'workout_plan_versions', 'workout_logs', 'trainer_reviews', 'users'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY gym_isolation ON %I FOR ALL TO ember_app USING (gym_id = %s) WITH CHECK (gym_id = %s)', t, cur, cur);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON %I TO ember_app', t);
  END LOOP;

  -- Append only: the app may add and read, never change or remove. The database refuses UPDATE and DELETE even if the code asks.
  FOREACH t IN ARRAY ARRAY['credit_ledger', 'audit_events'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY gym_read ON %I FOR SELECT TO ember_app USING (gym_id = %s)', t, cur);
    EXECUTE format('CREATE POLICY gym_append ON %I FOR INSERT TO ember_app WITH CHECK (gym_id = %s)', t, cur);
    EXECUTE format('GRANT SELECT, INSERT ON %I TO ember_app', t);
  END LOOP;
END $$;
--> statement-breakpoint

-- The gym itself: its row is visible by id, read only for now.
ALTER TABLE gyms ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE gyms FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY gym_self ON gyms FOR SELECT TO ember_app USING (id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
GRANT SELECT ON gyms TO ember_app;
--> statement-breakpoint

-- Exercises: Ember's own library has no gym and every gym can read it; a gym can add and change only its own.
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE exercises FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY exercises_read ON exercises FOR SELECT TO ember_app USING (gym_id IS NULL OR gym_id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
CREATE POLICY exercises_add ON exercises FOR INSERT TO ember_app WITH CHECK (gym_id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
CREATE POLICY exercises_change ON exercises FOR UPDATE TO ember_app USING (gym_id = nullif(current_setting('app.gym_id', true), '')) WITH CHECK (gym_id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON exercises TO ember_app;
--> statement-breakpoint

-- The two doors in the wall (`Repos.global` in src/api/repo/ports.ts). Each runs with the owner's rights, takes one value and returns the least it can.
-- A login is found before its gym is known; an invitation link carries no session. Nothing else crosses gyms.
CREATE FUNCTION ember_user_by_id(p_id text) RETURNS SETOF users
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
  AS $$ SELECT * FROM users WHERE id = p_id $$;
--> statement-breakpoint
CREATE FUNCTION ember_member_by_invite_token(p_token text) RETURNS TABLE (gym_id text, member_id text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
  AS $$ SELECT m.gym_id, m.id FROM members m WHERE m.invite_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') LIMIT 1 $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION ember_user_by_id(text) FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON FUNCTION ember_member_by_invite_token(text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION ember_user_by_id(text) TO ember_app;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION ember_member_by_invite_token(text) TO ember_app;
