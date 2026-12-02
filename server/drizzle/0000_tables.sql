CREATE TABLE "branches" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"address" text,
	"state_code" text NOT NULL,
	"invoice_prefix" text NOT NULL,
	"hours" jsonb NOT NULL,
	"rooms" jsonb NOT NULL,
	"active" boolean NOT NULL,
	CONSTRAINT "branches_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "gym_policies" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"cancellation_cutoff_hours" integer NOT NULL,
	"late_cancel_consumes_credit" boolean NOT NULL,
	"no_show_consumes_credit" boolean NOT NULL,
	"streak_threshold_percent" integer NOT NULL,
	"booking_horizon_days" integer NOT NULL,
	"session_minutes" integer NOT NULL,
	"members_may_choose_trainer" boolean NOT NULL,
	"review_cadence_days" integer NOT NULL,
	"missed_workouts_threshold" integer NOT NULL,
	"missed_workouts_window_days" integer NOT NULL,
	"credit_expiry_warning_days" integer NOT NULL,
	"no_show_after_minutes" integer NOT NULL,
	"mark_window_hours" integer NOT NULL,
	"partial_payments_enabled" boolean NOT NULL,
	"freeze_min_days" integer NOT NULL,
	"freeze_max_days" integer NOT NULL,
	"max_freezes_per_membership" integer NOT NULL,
	"cancellation_fee_paise" integer NOT NULL,
	"repeat_scan_window_minutes" integer NOT NULL,
	"grace_days" integer NOT NULL,
	"reminder_gap_days" integer NOT NULL,
	CONSTRAINT "gym_policies_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "gym_policies_one_per_gym" UNIQUE("gym_id")
);
--> statement-breakpoint
CREATE TABLE "gyms" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"legal_name" text,
	"gstin" text,
	"logo_url" text,
	"address" text,
	"email_templates" jsonb,
	"pt_pricing" jsonb,
	"currency" text NOT NULL,
	"time_zone" text NOT NULL,
	"subscription" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "gyms_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "staff_roles" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"branch_ids" jsonb NOT NULL,
	"limits" jsonb NOT NULL,
	CONSTRAINT "staff_roles_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"gym_id" text,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"role" text NOT NULL,
	"status" text NOT NULL,
	"mfa_enabled" boolean NOT NULL,
	"member_id" text,
	"login" jsonb,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"scope" text NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"notice_version" text NOT NULL,
	"recorded_by" text NOT NULL,
	CONSTRAINT "consents_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "members" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"date_of_birth" date,
	"gender" text,
	"home_branch_id" text NOT NULL,
	"joined_on" date NOT NULL,
	"qr_token" text NOT NULL,
	"emergency_contact" jsonb,
	"lead_source" text,
	"shares_contact_with" jsonb,
	"import_batch_id" text,
	"app_invite" jsonb,
	"invite_token_hash" text,
	"archived_at" timestamp with time zone,
	CONSTRAINT "members_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "trainer_assignments" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"trainer_id" text NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date,
	"assigned_by" text NOT NULL,
	"reason" text,
	CONSTRAINT "trainer_assignments_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"membership_id" text,
	"kind" text NOT NULL,
	"credits" integer NOT NULL,
	"direction" text,
	"booking_id" text,
	"ref_entry_id" text,
	"expires_on" date,
	"reason" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "credit_ledger_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "credit_ledger_idempotency_uq" UNIQUE("gym_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"number" text NOT NULL,
	"member_id" text NOT NULL,
	"membership_id" text,
	"branch_id" text NOT NULL,
	"place_of_supply" text NOT NULL,
	"issued_on" date NOT NULL,
	"due_on" date NOT NULL,
	"lines" jsonb NOT NULL,
	"discount_paise" bigint NOT NULL,
	"subtotal_paise" bigint NOT NULL,
	"tax_paise" bigint NOT NULL,
	"total_paise" bigint NOT NULL,
	"status" text NOT NULL,
	"purpose" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invoices_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "invoices_number_uq" UNIQUE("gym_id","number")
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"terms" jsonb NOT NULL,
	"status" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"visits_remaining" integer,
	"freezes" jsonb NOT NULL,
	"grace_until" date,
	"grace_days" integer,
	"canceled_effective_on" date,
	"cancel_reason" text,
	"auto_renew" boolean NOT NULL,
	"auto_renew_method" text,
	"renews_membership_id" text,
	"upgrade_of" text,
	"invoice_id" text,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "memberships_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"member_id" text NOT NULL,
	"branch_id" text NOT NULL,
	"method" text NOT NULL,
	"amount_paise" bigint NOT NULL,
	"status" text NOT NULL,
	"received_at" timestamp with time zone NOT NULL,
	"received_by" text,
	"receipt_number" text,
	"reference" text,
	"gateway_event_id" text,
	"failure_reason" text,
	"idempotency_key" text NOT NULL,
	"reconciliation" jsonb NOT NULL,
	CONSTRAINT "payments_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "payments_idempotency_uq" UNIQUE("gym_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"gym_id" text,
	"actor_id" text NOT NULL,
	"actor_role" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"action" text NOT NULL,
	"reason" text,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"member_id" text,
	"details" jsonb
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"branch_id" text NOT NULL,
	"kind" text NOT NULL,
	"trainer_id" text,
	"class_id" text,
	"room_id" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"credit_entry_id" text,
	"slot_key" text,
	"canceled_at" timestamp with time zone,
	"cancel_reason" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "bookings_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "bookings_idempotency_uq" UNIQUE("gym_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"branch_id" text NOT NULL,
	"membership_id" text,
	"at" timestamp with time zone NOT NULL,
	"method" text NOT NULL,
	"result" text NOT NULL,
	"message" text,
	"visit_debited" boolean NOT NULL,
	"recorded_by" text NOT NULL,
	"overridden_by" text,
	"override_reason" text,
	CONSTRAINT "check_ins_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "class_series" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"branch_id" text NOT NULL,
	"name" text NOT NULL,
	"trainer_id" text,
	"room_id" text,
	"rrule" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"capacity" integer NOT NULL,
	"waitlist_enabled" boolean NOT NULL,
	CONSTRAINT "class_series_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"series_id" text,
	"branch_id" text NOT NULL,
	"name" text NOT NULL,
	"trainer_id" text,
	"room_id" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"capacity" integer NOT NULL,
	"waitlist_enabled" boolean NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "classes_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "email_log" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text,
	"user_id" text,
	"booking_id" text,
	"invoice_id" text,
	"template" text NOT NULL,
	"to_address" text,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"detail" text,
	"attempts" integer,
	"last_attempt_at" timestamp with time zone,
	"campaign" text,
	"sent_at" timestamp with time zone NOT NULL,
	CONSTRAINT "email_log_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "lead_events" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"lead_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"actor_id" text,
	"detail" jsonb,
	CONSTRAINT "lead_events_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"source" text,
	"name" text NOT NULL,
	"phone" text,
	"email" text,
	"stage" text NOT NULL,
	"assigned_staff_id" text,
	"trial_at" timestamp with time zone,
	"follow_up_on" date,
	"converted_member_id" text,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "leads_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "waitlist_entries" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"class_id" text NOT NULL,
	"member_id" text NOT NULL,
	"position" integer NOT NULL,
	"offered_at" timestamp with time zone,
	"status" text NOT NULL,
	CONSTRAINT "waitlist_entries_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "waitlist_one_place_uq" UNIQUE("gym_id","class_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" text PRIMARY KEY NOT NULL,
	"gym_id" text,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"muscle_groups" jsonb NOT NULL,
	"equipment" jsonb NOT NULL,
	"instructions" text NOT NULL,
	"media_url" text,
	"substitution_ids" jsonb NOT NULL,
	"archived" boolean NOT NULL,
	"created_by" text
);
--> statement-breakpoint
CREATE TABLE "trainer_reviews" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"kind" text NOT NULL,
	"author_id" text NOT NULL,
	"body" text NOT NULL,
	"effort" integer,
	"recovery" integer,
	"obstacles" text,
	"follow_up_on" date,
	"created_at" timestamp with time zone NOT NULL,
	"read_by_member_at" timestamp with time zone,
	CONSTRAINT "trainer_reviews_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
CREATE TABLE "workout_logs" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"plan_version_id" text NOT NULL,
	"week_index" integer NOT NULL,
	"day_index" integer NOT NULL,
	"scheduled_on" date NOT NULL,
	"status" text NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"entries" jsonb NOT NULL,
	"effort" double precision,
	"notes" text,
	"feedback" jsonb,
	"entered_by" text NOT NULL,
	"entered_by_role" text NOT NULL,
	"corrections" jsonb NOT NULL,
	"idempotency_key" text NOT NULL,
	CONSTRAINT "workout_logs_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "workout_logs_idempotency_uq" UNIQUE("gym_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "workout_plan_versions" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"program_id" text NOT NULL,
	"version_number" integer NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"starts_on" date NOT NULL,
	"published_at" timestamp with time zone,
	"author_id" text NOT NULL,
	"notes" text,
	"days" jsonb NOT NULL,
	CONSTRAINT "workout_plan_versions_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gym_policies" ADD CONSTRAINT "gym_policies_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_gym_id_home_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","home_branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_assignments" ADD CONSTRAINT "trainer_assignments_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_assignments" ADD CONSTRAINT "trainer_assignments_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_gym_id_invoice_id_invoices_gym_id_id_fk" FOREIGN KEY ("gym_id","invoice_id") REFERENCES "public"."invoices"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_series" ADD CONSTRAINT "class_series_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_series" ADD CONSTRAINT "class_series_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_gym_id_branch_id_branches_gym_id_id_fk" FOREIGN KEY ("gym_id","branch_id") REFERENCES "public"."branches"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_gym_id_series_id_class_series_gym_id_id_fk" FOREIGN KEY ("gym_id","series_id") REFERENCES "public"."class_series"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_log" ADD CONSTRAINT "email_log_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_events" ADD CONSTRAINT "lead_events_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_events" ADD CONSTRAINT "lead_events_gym_id_lead_id_leads_gym_id_id_fk" FOREIGN KEY ("gym_id","lead_id") REFERENCES "public"."leads"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_gym_id_class_id_classes_gym_id_id_fk" FOREIGN KEY ("gym_id","class_id") REFERENCES "public"."classes"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_reviews" ADD CONSTRAINT "trainer_reviews_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_reviews" ADD CONSTRAINT "trainer_reviews_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_logs" ADD CONSTRAINT "workout_logs_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_logs" ADD CONSTRAINT "workout_logs_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_plan_versions_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_plan_versions_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "staff_roles_user_idx" ON "staff_roles" USING btree ("gym_id","user_id");--> statement-breakpoint
CREATE INDEX "users_gym_idx" ON "users" USING btree ("gym_id");--> statement-breakpoint
CREATE UNIQUE INDEX "members_qr_token_uq" ON "members" USING btree ("gym_id","qr_token");--> statement-breakpoint
CREATE INDEX "members_invite_hash_idx" ON "members" USING btree ("invite_token_hash");--> statement-breakpoint
CREATE INDEX "members_branch_idx" ON "members" USING btree ("gym_id","home_branch_id");--> statement-breakpoint
CREATE INDEX "credit_ledger_member_idx" ON "credit_ledger" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "invoices_member_idx" ON "invoices" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "memberships_member_idx" ON "memberships" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "payments_member_idx" ON "payments" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "audit_events_gym_at_idx" ON "audit_events" USING btree ("gym_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_slot_uq" ON "bookings" USING btree ("gym_id","slot_key") WHERE "bookings"."status" = 'booked' and "bookings"."slot_key" is not null;--> statement-breakpoint
CREATE INDEX "bookings_member_idx" ON "bookings" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "check_ins_branch_at_idx" ON "check_ins" USING btree ("gym_id","branch_id","at");--> statement-breakpoint
CREATE INDEX "check_ins_member_idx" ON "check_ins" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "classes_start_idx" ON "classes" USING btree ("gym_id","starts_at");--> statement-breakpoint
CREATE INDEX "email_log_campaign_idx" ON "email_log" USING btree ("gym_id","campaign");--> statement-breakpoint
CREATE INDEX "exercises_gym_idx" ON "exercises" USING btree ("gym_id");--> statement-breakpoint
CREATE INDEX "workout_logs_member_idx" ON "workout_logs" USING btree ("gym_id","member_id");--> statement-breakpoint
CREATE INDEX "plan_versions_member_idx" ON "workout_plan_versions" USING btree ("gym_id","member_id");