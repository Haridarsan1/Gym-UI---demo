CREATE TABLE "member_settings" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"member_id" text NOT NULL,
	"email" jsonb NOT NULL,
	"sound_on" boolean NOT NULL,
	"haptics_on" boolean NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "member_settings_gym_id_id_pk" PRIMARY KEY("gym_id","id")
);
--> statement-breakpoint
ALTER TABLE "gyms" ADD COLUMN "whatsapp_templates" jsonb;--> statement-breakpoint
ALTER TABLE "email_log" ADD COLUMN "channel" text DEFAULT 'email' NOT NULL;--> statement-breakpoint
ALTER TABLE "member_settings" ADD CONSTRAINT "member_settings_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_settings" ADD CONSTRAINT "member_settings_gym_id_member_id_members_gym_id_id_fk" FOREIGN KEY ("gym_id","member_id") REFERENCES "public"."members"("gym_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "member_settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "member_settings" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "gym_isolation" ON "member_settings" FOR ALL TO "ember_app" USING (gym_id = nullif(current_setting('app.gym_id', true), '')) WITH CHECK (gym_id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "member_settings" TO "ember_app";
--> statement-breakpoint
CREATE POLICY "gym_self_update" ON "gyms" FOR UPDATE TO "ember_app" USING (id = nullif(current_setting('app.gym_id', true), '')) WITH CHECK (id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
GRANT UPDATE ON "gyms" TO "ember_app";