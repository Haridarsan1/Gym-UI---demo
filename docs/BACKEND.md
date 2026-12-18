# Ember backend plan (M6B)

How Ember moves from demo mode (seeded IndexedDB behind `src/api/`) to a real multi-tenant Postgres backend, without breaking the demo on the way. The checklist is in [docs/PLAN.md](PLAN.md#m6b--real-backend); this file holds the reasoning, the schema and the order of work.

Written after an audit of `docs/REQUIREMENTS.md` against the code at the end of M6. Counts below come from searching the source and are approximate.

## 1. Decisions

| Decision | Choice |
|---|---|
| Naming | `tenantId` stays in TypeScript. The SQL column is `gym_id`. The repository layer maps between them. |
| Identity | One identity (email or phone) across gyms. A person can be a member at one gym and staff at another. |
| Which gym | Resolved from the URL: `/g/:slug` now, a subdomain later. A gym picker appears only when an identity belongs to more than one gym and there is no slug. |
| Server | Fastify, Postgres with Drizzle, pg-boss for jobs. On AWS: RDS and a container service (ECS or App Runner, still to choose). The web app stays on Vercel. |
| API origin | The API lives on a subdomain of the web app’s domain, so cookies work. CORS is limited to the web origin. |
| Encryption | RDS encryption at rest for launch. Assessments get restricted row-level security and an audit event for every staff view. Health free text goes through one `seal()` and `open()` module (identity functions at first) so column encryption can be added later without touching callers. |
| Photos and logos | A private S3 bucket. The database stores the object key. Downloads use short-lived signed URLs, issued only after the consent check, and write a `photo.view` audit event. |
| First migration | Includes `classes`, `class_series`, `waitlist_entries`, `leads` and `lead_events`, so release 2 does not need a second migration. Their screens stay in M7. Equipment and incidents are deferred. |

Dependencies for the server (Fastify, Drizzle, pg-boss) are approved but are not installed yet. They are added when the server skeleton starts, pinned and at least two weeks old, like every other dependency.

## 2. Audit: requirements against the code

**Built in demo mode:** all five roles; branches and role limits; members, trainers and assignments; assessments and goals; the exercise library; versioned plans and logs with charts; plans, memberships, renewals and the lifecycle; invoices, payments, refunds and credit notes; the credit ledger; check-in; bookings; policies; reports; member import; platform subscriptions and support access; the audit log. A01 to A04 pass; A05 passes except the backup restore.

**Missing, or a type with no behaviour:**

| Area | State |
|---|---|
| O01 classes | `GymClass` and `db.classes` exist but no code reads or writes them. No class booking, recurrence or capacity. |
| O02 waitlists | No record. Only a `waitlistEnabled` flag. |
| O03 leads and trials | No record. Only a `leadSource` string on `Member`, so no conversion history. |
| O05 equipment and incidents | Nothing. Deferred. |
| O04 reminders | The email log records what would be sent. No scheduler, no outbox, and a retry is a staff click. Inactivity and renewal reminders cannot fire. |
| M06 credit expiry | The ledger sums `expiry` entries but nothing writes one. |
| S04 | No real login, MFA, encryption or file access control. Data requests are recorded but no staff screen or job fulfils them. |
| S05, S06 | No backup restore, monitoring or server-side performance measurement. |
| M04 gateway | Simulated. No webhook signature check and no per-gym gateway settings. |
| SaaS billing | `SaasInvoice` has a status but no payment record. |
| O06, O07 | The leads, class utilisation and class no-show reports need the missing modules. |

## 3. Audit: data-model gaps

1. **Nested arrays that need to be rows:** `Invoice.lines`, `Membership.freezes`, `GatewaySettlement.lines`, `Goal.history`, `WorkoutLog.corrections`, `Branch.rooms`, `Branch.hours`, `StaffRole.branchIds`. Rooms are referenced by `Booking.roomId` and `GymClass.roomId` but live inside a branch’s JSON, so no foreign key is possible. Prescriptions and logged sets are nested JSON, so volume by exercise (P02), personal records and “archive but keep history” (W01) cannot be queried.
2. **Identity:** a `User` belongs to one gym with one role, and the role is repeated on `StaffRole`. A trainer cannot work at two gyms. The member invite token is stored in plain text on `Member`.
3. **Branch scope is uneven.** Invoices, payments, bookings and check-ins carry `branchId`. Refunds, credit entries, memberships and all training records do not, so a branch manager’s scope needs a join through the member.
4. **Tax:** a rate per line in basis points, but no tax settings, no stored CGST, SGST or IGST breakup, no SAC code, and no discount reason or approver.
5. **Gateway events** keep no raw payload, signature or provider name, and uniqueness is not per gym and provider.
6. **Records with no tenant or a nullable one:** `Exercise` (the Ember library), `AuditEvent` (platform events), `User` (platform administrators), and the global `SaasPlan`, `meta` and `idempotency`.

## 4. Audit: blockers to multi-tenant Postgres

1. **Isolation is hand-written.** About 184 `.get(id)` calls and about 42 explicit tenant comparisons. Dexie has no row-level security, so a missed check leaks. `memberInvites.ts` scans every gym’s members to find a token. Fix: row-level security with `SET LOCAL app.gym_id`, and, in the browser, tenant-scoped repositories (section 7).
2. **Idempotency is not tenant-safe.** `runOnce(key)` uses one global table and every `&idempotencyKey` index is globally unique. Some primary keys are built from client input (`inv_chg_${key}`, `rq_${key}`, `ci_${key}`). A colliding key from another gym would return or collide with that gym’s record.
3. **Concurrency relies on Dexie.** About 80 `db.transaction("rw", db.tables, …)` blocks assume one writer at a time. Postgres defaults to READ COMMITTED. Each one needs review: invoice numbers (`allocateNumber` is a read then a put), visit decrement on check-in, credit reservation, booking slot (`&slotKey` becomes a partial unique index), class capacity.
4. **Whole-table reads.** About 284 `toArray()` calls filter in JavaScript, and reports and the dashboard aggregate in the browser. They need SQL aggregates to meet the 2 s p95 target (S06).
5. **No repository seam.** Nearly every file in `src/api/` imports `db` and takes a browser session. `open()` also seeds demo data inside every call. The functions in `src/domain/` are pure and move over unchanged.
6. **QR tokens were guessable.** The import built them as `qr-${memberId}-${hash}` with a 31-multiplier string hash, and new members got only 32 random bits. Fixed in M6B step 2 (section 8). The deterministic tokens in the demo seed stay, because they are public sample data and `pass.test.ts` pins their format. The deterministic tokens in the demo seed stay, because they are public sample data and `pass.test.ts` pins their format.
7. **Media is stored in rows** (progress photos in `Measurement.mediaRef`, logos in `Tenant.logoUrl`, as data URLs).
8. **Time-driven state has no executor:** membership transitions, freeze end, credit expiry, support-session expiry (done lazily on read today), reminders, auto-renew. Time-based notifications (`renewal_due`, `invoice_overdue`, `credits_expiring`, `client_missed_workouts`, `daily_summary`) are generated idempotently on read in demo mode using `sourceKey`; `pg-boss` scheduled jobs will own them in production.
9. **Audit is not atomic or append-only.** Events are separate statements, not part of the action’s transaction, and nothing blocks an update or delete.
10. **No authentication:** no passwords, OTP, sessions, rate limits or MFA, and support-access impersonation has no server-side token.

## 5. Schema

**Conventions**

- UUIDv7 primary keys, generated by the server. Never derived from client input.
- Every tenant table has `gym_id uuid not null` as its first column and a unique `(gym_id, id)`. Child tables use composite foreign keys `(gym_id, parent_id)`, so a reference to another gym’s row is impossible.
- Row-level security on every tenant table: `USING (gym_id = current_setting('app.gym_id')::uuid)`. The API opens each request’s transaction with `SET LOCAL app.gym_id` and a non-owner database role.
- Gym-wide isolation is in the database. Branch, role and “own record” scope stays in `permissions.ts`, called from each module’s `policy.ts`.
- Money is `bigint` paise, with `CHECK` constraints on totals. Times are `timestamptz`, dates are `date`. Enums are `text` with a `CHECK`. Mutable tables have `created_at`, `updated_at` and `version`.
- Platform tables (no `gym_id`) are reachable only by the platform role. `audit_events.gym_id` is null for platform events.

```
-- PLATFORM (no gym_id)
saas_plans, saas_plan_limits
gyms(id = the gym_id, slug unique, name, legal_name, gstin, address, tz, currency, logo_key, settings jsonb)
gym_subscriptions(gym_id, saas_plan_id, state, trial_ends_at, renews_on, past_due_since, suspended_on, canceled_on)
saas_invoices(gym_id, …)  saas_payments(gym_id, …)  plan_requests(gym_id, …)
support_sessions(gym_id, admin_identity_id, reason, started_at, expires_at, ended_at, ended_by)

-- IDENTITY AND ACCESS
identities(id, email citext unique, phone unique, password_hash, status)      -- one person, all gyms
auth_factors(identity_id, kind, secret_ref)  auth_sessions  otp_challenges
gym_users(gym_id, id, identity_id, kind[staff|member], status)
staff(gym_id, id, gym_user_id, role, refund_limit_paise, can_override_checkin, max_overrides_per_day,
      max_discount_bp, can_manage_frontline, can_view_client_health)
staff_branches(gym_id, staff_id, branch_id)
invites(gym_id, id, gym_user_id, token_hash, expires_at, used_at)

-- ORGANISATION
branches(gym_id, id, name, city, address, state_code, invoice_prefix, active)
branch_hours(gym_id, branch_id, weekday, opens, closes)   rooms(gym_id, id, branch_id, name, capacity)
gym_policies(gym_id pk, …)   tax_rates(gym_id, id, name, rate_bp, sac)   number_series(gym_id, prefix, fy, last)

-- MEMBERS
members(gym_id, id, gym_user_id null, home_branch_id, name, phone, email, dob, gender,
        qr_token_hash, qr_rotated_at, lead_id null, joined_on, archived_at)
member_contact_links(gym_id, member_id, other_member_id)
trainer_assignments(gym_id, id, member_id, trainer_staff_id, effective_from, effective_to, assigned_by, reason)
consents(gym_id, id, member_id, scope, granted_at, withdrawn_at, notice_version, recorded_by)
member_settings  data_requests  import_batches  import_rows(gym_id, batch_id, row_no, status, errors jsonb)

-- LEADS (first migration, screens in M7)
leads(gym_id, id, source, name, phone, email, stage, assigned_staff_id, trial_at, follow_up_on, converted_member_id)
lead_events(gym_id, id, lead_id, at, kind, actor_id, detail jsonb)           -- conversion history

-- PLANS AND MEMBERSHIPS
membership_plans(gym_id, id, name, kind, price_paise, tax_rate_bp, duration_days, visits, class_entitlements,
                 pt_credits, effective_from, effective_to, max_discount_bp, grace_days, active)
plan_branches(gym_id, plan_id, branch_id)
memberships(gym_id, id, member_id, plan_id, terms jsonb /* snapshot of the sale */, status, starts_on, ends_on,
            visits_remaining, grace_until, cancel_effective_on, auto_renew, renews_membership_id, upgrade_of, invoice_id)
membership_freezes(gym_id, membership_id, from_date, to_date, reason)
  UNIQUE (gym_id, invoice_id) WHERE invoice_id IS NOT NULL                   -- one invoice buys one membership

-- BILLING
invoices(gym_id, id, number, branch_id, member_id, membership_id, place_of_supply, issued_on, due_on, subtotal_paise,
         discount_paise, discount_reason, discount_approved_by, total_paise, status, purpose jsonb)
  UNIQUE (gym_id, number)
invoice_lines(gym_id, invoice_id, line_no, description, qty, unit_paise, sac)
invoice_tax_lines(gym_id, invoice_id, kind[cgst|sgst|igst], rate_bp, amount_paise)
payments(gym_id, id, invoice_id, member_id, branch_id, method, amount_paise, status, received_at, received_by,
         receipt_number, reference, gateway_event_id, failure_reason, reconciliation_status, settlement_line_id,
         idempotency_key)  UNIQUE (gym_id, idempotency_key)
refunds(gym_id, id, payment_id, invoice_id, branch_id, amount_paise, reason, status, requested_by, approved_by, credits_reversed)
refund_requests  credit_notes  credit_note_lines  day_closes
gateway_accounts(gym_id, provider, key_ref)
gateway_events(gym_id, id, provider, provider_event_id, type, raw jsonb, signature_ok, deliveries, payment_id)
  UNIQUE (gym_id, provider, provider_event_id)
gateway_settlements(gym_id, …)  settlement_lines(gym_id, settlement_id, reference, amount_paise)

-- CREDITS (append-only: a trigger refuses UPDATE and DELETE)
credit_ledger(gym_id, id, member_id, membership_id, kind, credits, direction, booking_id, ref_entry_id,
              expires_on, reason, created_by, idempotency_key)               -- the balance is a view

-- SCHEDULING AND ENTRY
trainer_availability  trainer_shifts  trainer_leave
class_series(gym_id, id, branch_id, room_id, trainer_id, rrule, capacity, waitlist_enabled)
classes(gym_id, id, series_id, starts_at, ends_at, capacity, status)
waitlist_entries(gym_id, id, class_id, member_id, position, offered_at, status)
bookings(gym_id, id, member_id, branch_id, kind, trainer_id, class_id, room_id, starts_at, ends_at, status,
         credit_entry_id, slot_key, idempotency_key)
  UNIQUE (gym_id, slot_key) WHERE status = 'booked'                           -- A03
  optional EXCLUDE USING gist (gym_id WITH =, trainer_id WITH =, tstzrange(starts_at, ends_at) WITH &&) WHERE status = 'booked'
check_ins(gym_id, id, member_id, branch_id, membership_id, at, method, result, visit_debited, recorded_by,
          overridden_by, override_reason, idempotency_key)

-- TRAINING
exercises(gym_id NULL = the Ember library, …)  exercise_substitutions
program_templates  template_days  template_prescriptions
workout_programs  workout_plan_versions(gym_id, id, member_id, program_id, version_no, status, starts_on, author_id)
plan_days  plan_prescriptions                                                 -- immutable once published
workout_logs(gym_id, id, member_id, plan_version_id, week_idx, day_idx, status, entered_by, entered_by_role,
             effort, notes, idempotency_key)
workout_log_entries  workout_log_sets  workout_log_corrections                -- the original is kept
goals  goal_history  measurements  progress_media(gym_id, id, measurement_id, object_key, consent_id)
assessments        -- health data: restricted policy, health text through seal()/open()
trainer_reviews  badge_awards

-- COMMUNICATION
email_templates  email_outbox(gym_id, id, template, to, subject, body, status, attempts, next_attempt_at, provider_msg_id)
-- Future MessageChannel interface: email and whatsapp providers share a common send/log contract;
-- WhatsApp currently opens wa.me links with status = 'opened' and can swap to a Business API provider without changing callers.

-- SYSTEM
audit_events(gym_id NULL for platform, actor, actor_role, at, action, reason, entity_type, entity_id, member_id, details)
   -- partitioned by month, insert only (no UPDATE or DELETE grant); written in the action’s transaction
idempotency_keys(gym_id, actor_id, route, key, request_hash, response, expires_at)
   -- primary key (gym_id, actor_id, route, key); the same key with a different request_hash returns 409
job_runs
```

Deferred: `equipment`, `maintenance_tasks`, `service_records`, `incidents` (restricted), `incident_actions` (M7).

## 6. Server folder structure

The server lives in the same repository so `src/domain/` and the Zod types are shared.

```
packages/shared/            domain/ and types/ moved out of src/, used by the web app and the server
server/src/
  main.ts  app.ts  config/
  db/
    client.ts  withGym.ts       one transaction per request: SET LOCAL app.gym_id, non-owner role
    migrations/  rls/  seeds/   (seeds replace src/demo/seed*.ts)
  http/
    middleware/                 auth  gymContext (from /g/:slug)  idempotency  rateLimit  errors  audit
    routes/                     member/ trainer/ desk/ owner/ admin/ webhooks/
  modules/<name>/               identity tenancy members training scheduling checkin
                                memberships billing credits comms reports platform compliance
    service.ts                  the business flow; calls the shared domain functions
    repo.ts                     the only place that writes SQL
    policy.ts                   wraps permissions.ts: branch, role and own-record scope
    dto.ts                      Zod input and output, matching today’s view-model shapes
  integrations/                 payments/ (gateway)  mail/  storage/ (S3)  crypto/ (seal, open)
  jobs/                         membershipTransitions creditExpiry reminders emailOutbox supportExpiry waitlistOffers
  test/                         tenancy.spec.ts: every route, called with another gym’s token, must answer 404
src/api/                        becomes a thin HTTP client with the same signatures and hooks
```

## 7. Migration order

1. **Repository seam (browser).** Interfaces in `src/api/repo/` with Dexie as the first implementation. Every method is scoped to one gym by construction, so `get(id)` of another gym’s row returns nothing. A reusable contract test (`describeRepoContract`) runs against Dexie now and against Drizzle later. A ratchet test (`src/api/repoBoundary.test.ts`) lists the files that may still import `@/demo/db` and shrinks as files move. Converted in this order: identity (`context.ts`, `memberInvites.ts`), then check-in and pass, then members, memberships, billing, credits, bookings, training.

   Built (step 3): `src/api/repo/ports.ts` (portable interfaces), `dexie/` (the implementation), `contract.ts` (the shared suite: isolation for every method, scoped writes, the named cross-gym reads, transaction rollback including the audit event), and `repoBoundary.test.ts` (the ratchet). A `GymRepos` is bound to one gym: another gym’s row looks like a row that does not exist, and writing a row that carries another gym’s id throws `TenantMismatchError`. `Repos.global` has exactly two reads that cannot know the gym yet: a login by id, and an invitation by token.

   Done (step 5): `checkin.ts` and `pass.ts` (desk search, check-in, override, today’s list, the member’s pass and the demo door scan) use repositories, with the check-in, the visit debit and the override’s audit event in one transaction. “Today” and the override cap now ask for an India day as two instants (`istDayRange` in `domain/dates.ts`), which is what an indexed SQL range needs.

   Done (step 4): `context.ts` (who is calling) and `memberInvites.ts` read and write only through repositories. The invitation join looks the member up across gyms once, then re-reads and re-checks them inside that gym’s transaction.
2. **Server skeleton, then the contract suite on Postgres (before more files are converted).** `server/` (own package.json, Fastify, Docker Postgres, pg-boss smoke test), Drizzle migrations for the tables behind the existing ports, RLS with `set_config('app.gym_id', …, true)` per transaction, Postgres repositories, and `describeRepoContract` run against them unchanged. Only then continue converting files, one aggregate at a time, each adding its repository to both implementations. Auth follows.

   **Built (steps 7 to 9 of the checklist):** `server/` (own `package.json` and lockfile, not a workspace, so Vercel’s install and build are unchanged; the root `tsconfig` and Vitest do not see it). `docker compose` runs Postgres 17.6 with `ember_owner` (owns tables, runs migrations, has BYPASSRLS so migrations, test seeding and the two lookup functions can see across gyms) and `ember_app` (what the server connects as: no ownership, no BYPASSRLS). `drizzle/0000_tables.sql` is generated from `server/src/db/schema/`; `drizzle/0001_rls.sql` is hand-written: `ENABLE` and `FORCE` RLS on every table with `gym_id = nullif(current_setting('app.gym_id', true), '')`; `audit_events` and `credit_ledger` get only SELECT and INSERT, so the database refuses UPDATE and DELETE; Ember’s shared exercises (no gym) are readable by every gym and writable by none; `ember_user_by_id` and `ember_member_by_invite_token` are the two SECURITY DEFINER doors, the second comparing a sha256 of the token and returning only `(gym_id, member_id)`. `postgresRepos()` (`server/src/db/postgres/`) implements the same `Repos`: `withGym` opens a transaction and runs `select set_config('app.gym_id', $1, true)` first. `postgres.contract.test.ts` runs `describeRepoContract` from `src/api/repo/contract.ts` unchanged against `ember_app`; no case needed editing for Postgres. The server imports the ports and the contract through a tsconfig path (since the HTTP slice step 1, from `packages/shared`).

   Run it: `cd server && npm install && npm run db:up && npm test` (the tests use the `ember_test` database and migrate it first). `npm run db:migrate` migrates the `ember` database (copy `.env.example`).

   Found while building it:
   - Tenant tables are keyed `(gym_id, id)`, not by `id` alone, so a client-chosen id that exists in another gym is no longer a collision (the open item in section 8 is closed for these tables). `users`, `audit_events` and `exercises` keep `id` alone because their `gym_id` can be null.
   - Bound parameters and arrays: `pg` sends a JavaScript array as a Postgres array, so jsonb columns use Drizzle’s `jsonb` (which stringifies); a custom column type that did not failed the first contract run.
   - A raw `db.execute` skips Drizzle’s column mappers (timestamps arrive as text), so the global user lookup maps its row by hand.
   - With no gym set, a query returns nothing from any table except Ember’s shared exercises, which belong to no gym (tested).
   - Interim: `members.app_invite` still holds the token in jsonb next to `invite_token_hash`. It goes when invitations move server-side (store only the hash, add an expiry).

   Deviations from section 5, made so the existing suite can run unchanged: ids are `text`, not `uuid` (the domain and the demo use opaque string ids; the server will still generate UUIDv7 strings); nested values that a port returns inside one record are `jsonb` for now (invoice lines, membership terms and freezes, branch hours and rooms, plan days, log entries, gym subscription), to be normalised per module later; `users` mirrors the domain `User` (nullable `gym_id` for platform administrators) until shared identity arrives with auth; `timestamptz` keeps the instant, not the offset; `set_config(…, true)` is used instead of the literal `SET LOCAL` because `SET LOCAL` takes no bind parameter (same transaction scope). The server imports the portable ports and contract from `../src/` through a tsconfig path; moving them to a shared package is a step before a container image is built.
3. **First vertical slice on the server:** identity, members, check-in. The web app calls it over HTTP behind a flag; demo mode stays the default.
4. **Transaction-heavy modules** (billing, credits, bookings), each with concurrency tests for the races in section 4.
5. **Reports and dashboard as SQL.**
6. **Jobs, media and the gateway webhook.**
7. **Isolation test and a backup-restore drill** (A05), then MFA for owners and administrators (S04).

## 8. QR tokens, and found while converting

- **QR tokens (done):** new members and imported members get `qr-` plus 130 random bits from `crypto.getRandomValues`. The desk pass code is the first 18 characters after `qr-`, about 90 bits. Existing tokens keep working because nothing is migrated. The seed’s deterministic tokens are left as they are. The server will store only a hash (`qr_token_hash`) and rotate it on request.
- **Found while converting:**
  - `CheckIn` has no idempotency key and its id is derived from the client’s key (`ci_${key}`). On the server the id is generated and the key is a unique column.
  - Some ids are built from client input: `inv_chg_${key}`, `rq_${key}`. The same fix applies.
  - The desk’s QR lookup scans every member of the gym. In SQL it compares a hash on an index.
  - **The member invitation token was guessable too, and is fixed.** It was `inv_` plus two 31-multiplier string hashes of the member id and the batch key, so the same member and key always gave the same token. `newInviteToken()` (`src/domain/qrToken.ts`) now makes `inv_` and 26 random base32 characters (130 bits) from `crypto.getRandomValues`, with a test that it is not derived from the member id or the key. Invitations sent before this keep working until used; nothing is migrated. Still to do on the server: store a hash of the token (the Postgres lookup is by hash) and give it an expiry.
  - **Dexie transactions:** the callback must itself be an `async` function. A plain arrow that returns a promise made Dexie commit early (`PrematureCommitError`) in the invitation flow. The repository contract suite does not reproduce this (it passes either way); the `memberInvites` tests do. This is a Dexie rule only, and goes away with the demo database.
  - **Bundle:** moving `context.ts` onto repositories added about 1.0 KB gzipped to every area’s return-visit download (`/m` 145.0 to 146.0 KB of the 170 KB budget), because the Dexie repositories sit in the shared chunk. Each new port adds a little more; split them by aggregate if it matters.
  - After converting `checkin.ts`, an id that already exists in another gym (a client key that collides) no longer returns that gym’s check-in: the scoped `get` finds nothing, and the `add` then fails on the primary key. Safe, but the fix that matters is server-generated ids.
  - Unconverted code that still reads the database directly joins the same Dexie transaction, so files can be converted one at a time. `policies.ts`, `desk.ts` and `member.ts` are converted (step 6); the server and the contract suite on Postgres come before more files.


## 9. The shared package (HTTP slice, step 1)

`src/domain/`, `src/lib/when.ts` (the domain formats dates with it) and the repository `ports.ts` and `contract.ts` now live in `packages/shared/src/` (`domain/`, `lib/`, `repo/`). Importers did not change: path aliases map the old names to the new place in `tsconfig.json`, `config/shared-aliases.ts` (Vite and Vitest) and `server/tsconfig.json`, and `src/api/sharedAliases.test.ts` fails if the three disagree. The package has no build step and no dependencies of its own (zod comes from the importing app), and is not an npm workspace, so Vercel’s install and build are unchanged. The portable services move there in step 2.
