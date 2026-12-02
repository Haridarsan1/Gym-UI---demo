import { PgBoss } from "pg-boss";

/**
 * The job queue (membership transitions, credit expiry, reminders, the email outbox). It keeps its own `pgboss` schema in the same database, so it
 * connects as the owner role, which may create it. No jobs are registered yet.
 */
export function makeBoss(adminDatabaseUrl: string): PgBoss {
  return new PgBoss({ connectionString: adminDatabaseUrl, schema: "pgboss", application_name: "ember-jobs" });
}
