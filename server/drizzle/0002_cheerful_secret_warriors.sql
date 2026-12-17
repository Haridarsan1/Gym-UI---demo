CREATE TABLE "notifications" (
	"gym_id" text NOT NULL,
	"id" text NOT NULL,
	"recipient_user_id" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"link" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone,
	"source_key" text NOT NULL,
	CONSTRAINT "notifications_gym_id_id_pk" PRIMARY KEY("gym_id","id"),
	CONSTRAINT "notifications_source_key_uq" UNIQUE("gym_id","source_key")
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_gym_id_gyms_id_fk" FOREIGN KEY ("gym_id") REFERENCES "public"."gyms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_recipient_idx" ON "notifications" USING btree ("gym_id","recipient_user_id","created_at");
--> statement-breakpoint
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "gym_isolation" ON "notifications" FOR ALL TO "ember_app" USING (gym_id = nullif(current_setting('app.gym_id', true), '')) WITH CHECK (gym_id = nullif(current_setting('app.gym_id', true), ''));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "notifications" TO "ember_app";