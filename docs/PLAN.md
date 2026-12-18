# Ember product plan

This is the plan for building the Ember gym management app on top of the existing marketing site. It is written for both people and Claude Code: every milestone has a scope, the requirement IDs it covers (from `docs/REQUIREMENTS.md`), and a definition of done.

**Status key:** `[ ]` not started · `[~]` in progress · `[x]` done. Claude Code updates the checkboxes as work lands.

---

## 1. What we are building

One responsive web app (installable on phones as a PWA) that serves all five roles from the requirements:

| Role (req.) | Where they work | Main device | Feel |
|---|---|---|---|
| Member (R05) | `/m` | Phone | Playful, motivating, Duolingo-style |
| Trainer (R04) | `/t` | Phone, sometimes tablet | Fast, encouraging, action-first |
| Front desk and finance (R03) | `/desk` | Desktop or tablet at the counter, phone as backup | Quick, clear, big feedback |
| Owner and branch manager (R02) | `/owner` | Desktop and phone | Calm, precise, data-dense |
| Platform admin (R01) | `/admin` | Desktop | Plain and functional |

The marketing site (`/`, `/signup`, `/login`) stays as it is.

### Demo-first data layer

Until a backend exists, the app runs in **demo mode** against a typed in-browser API (`src/api/`) backed by seeded data saved in IndexedDB. Every screen calls the same functions a real backend would answer, so swapping in real HTTP calls later changes one layer, not the screens. Demo mode simulates network delay, failures, retries and concurrent requests, so acceptance scenarios A01–A05 can be demonstrated on Vercel.

Seed data: one gym ("Pulse Fitness", 3 branches: Andheri, Bandra, Powai), about 150 members across every membership state, 6 trainers, front-desk and finance staff, plan catalogue, 12 weeks of invoices, payments, check-ins, bookings, workout plans and logs, measurements and goals. Indian names, INR, GST, Asia/Kolkata.

---

## 2. Experience principles

1. **Useful first, delightful second.** Every animation confirms an action, shows progress or guides the next step. Nothing decorative blocks work.
2. **Two moods, one brand.**
   - *Member and trainer apps* are game-like: 3D press buttons, streaks, celebrations, a program path and haptics. No mascot (decided).
   - *Desk, owner, finance and admin consoles* are calm and fast: dense tables, keyboard shortcuts, ⌘K search, subtle motion. Gamification never appears where money or access decisions are made.
3. **One tap for the common case.** Targets are pre-filled (W03), "Done as prescribed" logs a set in one tap, check-in is one scan.
4. **Never lose work.** Drafts autosave (W03), forms survive refresh, retries never duplicate (W03, M04, S01).
5. **Honest numbers.** Metrics follow P03 and O07 definitions exactly; missing data shows as gaps, never as zero.
6. **Fast on a ₹12,000 Android phone over 4G.** See performance budgets in section 6.
7. **Accessible.** WCAG 2.2 AA, 44 px touch targets, full keyboard support, all motion off with reduced motion.

---

## 3. Design system additions (extends the marketing site theme)

Keep the existing tokens (`tailwind.config.ts`, `src/styles/index.css`): cream canvas, clay surfaces, Ember orange, lilac and mint, plum-ink text, Outfit and Big Shoulders Display.

New pieces:

| Piece | Description |
|---|---|
| **3D press button** (`Button3D`) | Duolingo-style: solid face plus a darker bottom lip (`box-shadow: 0 4px 0 <darker>`). On press the face moves down 4 px and the lip disappears. Variants: ember, mint, lilac, ink, white. Ember is dark enough for white text (4.7:1); mint and lilac are light faces with dark text (7.7:1 and 8.4:1). A test keeps every pair at 4.5:1 or more. Used for primary actions in member and trainer apps. |
| **Program path** | Vertical, gently zig-zagging path of workout nodes (like Duolingo’s lesson path). Done = ember with check, today = pulsing with a “Start” bubble, upcoming = clay grey, missed = outlined, skipped = dashed. Week headers as path milestones. |
| **Celebration system** | `celebrate({ kind })` for: workout complete, personal record, goal achieved, streak extended, check-in success. Confetti in brand colours, XP and stat count-ups, badge pop. Short, skippable, off with reduced motion. One shared component, so it stays consistent. |
| **Streak flame and weekly ring** | Streak counts *weeks in a row* the member hit their planned workouts (healthy for gyms; no daily guilt). Frozen membership pauses the streak instead of breaking it. |
| **Badges** | Milestones that reflect real effort: first workout, 10/50/100 workouts, first PR, 4-week streak, goal achieved, 50 check-ins. No pay-to-earn badges. |
| **Haptics and sound** | `navigator.vibrate` on set logged, PR and check-in (Android). Optional sounds, off by default, member setting. |
| **Status pills** | Membership = filled, invoice = outlined (M02). Workout: completed, partial, skipped (never red). Booking: booked, cancelled, attended, no-show. |
| **Data components** | `DataTable` (sort, filter, column picker, CSV export, virtualised), `StatCard`, `TrendChart`, `BarChart`, `Heatmap`, `Ring` built as lightweight SVG (no heavy chart library). |
| **App shell** | Member and trainer: bottom tab bar with a raised centre action. Staff: left sidebar on desktop, bottom bar plus “More” sheet on mobile, branch switcher, ⌘K command palette. |
| **Feedback** | Toasts with undo where safe, inline errors in plain language, skeletons (never spinners for page loads), empty states that say what to do next. |

---

## 4. Feature map by role

Release labels follow the requirements: **R1** = proposed first release, **R2** = proposed second release.

### 4.1 Member app `/m` (R05)

| Screen | What it does | Requirements | Delight |
|---|---|---|---|
| **Home** | Today’s workout, next booking, weekly ring, streak, sessions left, renewal date; a card when the trainer shares a new review | T07 | Streak flame, ring fills, greeting by time of day |
| **Plan** | Current plan as a path (M7: was “Program path”); tap a node to preview; see past weeks | T03, T06 | Duolingo-style path, “Start” bubble on today |
| **Workout session** | Exercise by exercise: instructions, alternatives, prescribed vs actual, pre-filled targets, one-tap “Done as prescribed”, rest timer, substitutions, skip set, notes, effort (RPE) | W03, T05, W01 | 3D buttons, rest timer ring, haptics, PR detection |
| **Workout complete** | Summary: completed/partial/skipped, volume (load × reps), PRs, effort and feedback | W03, P02, P04 | Celebration, XP and volume count-up, badges |
| **Progress** | Charts by metric and date range: weight, measurements, strength, volume, attendance, completion; baseline, latest, change; PR list; goals; a **Reviews** section (shared trainer reviews) | P01–P04 | Self-drawing charts, goal trophies |
| **Book** | Book personal training sessions (M7: was “Bookings”, a tab of its own; floor slots and classes arrive in phases 4 and 5) against trainer availability and credits; reschedule/cancel with policy shown before confirming; upcoming and past | T04, O01, M06 | Slot picker with clear credit cost |
| **Membership** | Plan, status, validity, visits left, freeze info, renew/upgrade, auto-renew opt-in, invoices, receipts (download), payment history | M01–M04 | One-tap renew with confirmation stamp |
| **Check-in pass** | Personal QR code, brightness boost, last check-ins | M05 | Pass flips when scanned (polling in demo) |
| **Reviews and check-ins** | A section inside Progress (Progress → Reviews, not in the avatar menu): shared trainer reviews, submit feedback on effort, recovery and obstacles | P04, T06 | — |
| **Me** | Profile, consent (photos, assessments, marketing), notification preferences, data export request, log out | S04, O04 | — |

### 4.2 Trainer app `/t` (R04)

| Screen | What it does | Requirements |
|---|---|---|
| **Today** | Assigned members, today’s sessions, overdue reviews, recent missed workouts, expiring credits, members awaiting a plan, each with a one-tap action | T07 |
| **Clients** | Search and filter assigned clients; adherence at a glance | T01, S03 |
| **Client profile** | Overview, current plan, logs (with author), progress, assessments, goals, private notes vs shared feedback, history from previous trainers (authorised, authors preserved) | T02, T05, T06, P01–P04, A02 |
| **Assessment** | Experience, availability, preferences, member-reported restrictions, baseline measurements, goals with target dates and review cadence; sensitive fields optional and access-controlled | T02, P01 |
| **Program builder** | Program → week → day → exercises; sets, reps or ranges, load, duration, distance, rest, tempo, effort, cues, warm-up and cooldown; drag to reorder; copy templates; preview as member; publish as a new dated version | W02, T03, T06 |
| **Templates** | Personal and gym-wide templates | W02 |
| **Exercise library** | Browse, search, filter by muscle and equipment; tenant exercises; archive (kept in history) | W01 |
| **Log for a client** | Coach-led session logging; entries marked as entered by trainer | T05 |
| **Review** | Adherence (P03), trends, client feedback; shared feedback or private note; schedule follow-up | T06, P04 |
| **Schedule** | Availability, shifts, leave; booked sessions; mark attended or no-show | O01, O02, T04, M06 |

### 4.3 Front desk `/desk` (R03)

| Screen | What it does | Requirements |
|---|---|---|
| **Check-in** (home) | Search or QR scan (camera); eligibility result (branch, plan validity, visits, restrictions); repeat-scan protection; override with reason; live list of today’s check-ins | M05, A04 |
| **New member** | Wizard: details and duplicate check → consent → plan (snapshot terms) → trainer and effective date → invoice and payment → QR pass sent | T01, M01, M03, O03 |
| **Member profile** | Membership (status, freeze, renew, upgrade, cancel with effective date), invoices and dues, payments, credits ledger, bookings, check-ins, assigned trainer, communications | M02–M06, T01 |
| **Tax receipt** | One invoice as an Indian tax receipt, to show or print (the same document the member gets) | M03 |
| **Collect payment** | Cash, UPI, card, transfer; partial if enabled; receipt by email or print | M03 |
| **Bookings** | Day and week calendar by trainer and room; book against availability and credits; conflict-safe | T04, O01, A03 |
| **Dues** | Unpaid and failed invoices, reminder actions | M03, O04 |

Restrictions (R03): no access to assessments or progress photos anywhere in `/desk`.

### 4.4 Finance (R03, inside `/desk` with finance permissions)

| Screen | What it does | Requirements |
|---|---|---|
| **Invoices and payments** | Search, filter by status and branch, billed vs collected | M03, O07 |
| **Refunds** | Authorised partial or full refunds, effect on credits, transaction history | M04, M06 |
| **Reconciliation** | Match collections to gateway settlements and cash records; flagged discrepancies (duplicate gateway events) | M03, M04 |
| **Exports** | Role-scoped CSV exports | O06, S03 |

### 4.5 Owner and branch manager `/owner` (R02)

| Screen | What it does | Requirements |
|---|---|---|
| **Dashboard** | Collections vs billed, dues, active and expiring memberships, renewals, check-ins heat map, trainer utilisation, alerts | O06, O07 |
| **Reports** | Memberships, renewals (cohort definition), leads and conversions, check-ins and peak hours, classes and no-shows, trainer utilisation, PT credits, invoices, collections, dues, refunds; filter by branch and date; CSV | O06, O07 |
| **Members** | Full list with filters and bulk actions | M02 |
| **Plans and pricing** | Trial, time-based and visit-based plans; prices, effective dates, branch coverage, visits, class entitlements, training credits; taxes and discounts | M01, M03 |
| **Staff and roles** | Invite staff, assign roles and branches, permission limits, including “Can view client health and progress photos” (off by default; owners and branch managers only) | R02, S03 |
| **Branches** | Hours, rooms, capacity, locale | O01 |
| **Policies** | Check-in window, freeze rules, grace periods, cancellation cutoffs, no-show rules, proration, partial payments | M02, M05, T04, O02 |
| **Communications** | Templates, delivery log, retry status, consent-aware sending (email first) | O04 |
| **Import members** | CSV upload, preview, row-level errors, idempotent retry | S01 |
| **Subscription** | Ember plan, limits usage, features, billing dates, software invoices (separate from member billing) | S02 |
| **Audit log** | Membership changes, refunds, credit adjustments, permission changes, sensitive edits, every view of an assessment or progress photo, support access | S05 |
| **Settings** | Gym profile, logo (white-label), GSTIN, currency, time zone | Operating assumptions |

### 4.6 Platform admin `/admin` (R01)

| Screen | What it does | Requirements |
|---|---|---|
| **Gyms** | List, health, subscription state (trial, paid, past due, suspended, cancelled), usage vs limits | S02, S06 |
| **Tenant detail** | Plan, limits, entitlements, billing, onboarding progress | S01, S02 |
| **Support access** | Request time-limited, reasoned access; visible banner while active; auto-expiry; audited | R01, S05 |
| **Ember plans** | Plan limits by branches, staff or active members | S02 |

### 4.7 Release 2 modules

| Module | Requirements |
|---|---|
| Group classes, recurring schedules, capacity, waitlists with auto-offer | O01, O02 |
| Leads and trials pipeline (source, stage, follow-ups, conversion with duplicate check) | O03 |
| Equipment and maintenance, incidents (restricted) | O05 |
| Configurable notifications | O04 |
| Advanced analytics | O06 |
| Automated payment reconciliation | M03, M04 |

Optional expansion (POS, chat, wearables, nutrition) is out of scope until rollout gyms are chosen.

---

## 5. Architecture

| Area | Choice | Why |
|---|---|---|
| Framework | React 18, TypeScript (strict), Vite 5 | Already in place |
| Routing | React Router 6, lazy-loaded route modules per role | Small initial bundle per role |
| Server state | TanStack Query | Caching, optimistic updates, retries, background refresh |
| Local UI state | React state and context; Zustand only if a store is truly shared | Keep it simple |
| Forms | React Hook Form + Zod | Fast, typed validation; same schemas validate API input in demo mode |
| Tables and lists | TanStack Table + TanStack Virtual | Large member lists stay smooth |
| Dates | date-fns + date-fns-tz, Asia/Kolkata default | Small, tree-shakeable |
| Motion | Framer Motion via `LazyMotion` + `domAnimation` | Smaller bundle |
| Charts | Own SVG components | Avoids a 100 KB chart dependency |
| QR | `qrcode` (generate), `@zxing/browser` or `BarcodeDetector` (scan, lazy-loaded on desk only) | Only the desk downloads the scanner |
| Confetti | `canvas-confetti` (lazy) | ~4 KB, loaded only when celebrating |
| Drag to reorder | `@dnd-kit/core` and `@dnd-kit/sortable` (approved and confirmed for M2; exact pins, published at least two weeks before they are added) | Program builder only, in its own chunk. Move up and Move down buttons stay for keyboard users |
| Demo database | Dexie (IndexedDB) with seed + reset | Survives refresh; reset button for demos |
| Repositories (M6B) | `src/api/repo/`: interfaces scoped to one gym, Dexie as the first implementation | API code stops importing Dexie, so the same service code can later run on the server against Postgres. See [docs/BACKEND.md](BACKEND.md) |
| Server (M6B, installed in `server/`) | Fastify 5.12.8, drizzle-orm 0.45.4, drizzle-kit 0.31.11, pg 8.23.1, pg-boss 12.38.2, tsx 4.23.15 (exact pins, own lockfile); AWS (RDS and a container service) later; the web app stays on Vercel | Approved after M6; added when the server skeleton started. See [docs/BACKEND.md](BACKEND.md) |
| Offline | `vite-plugin-pwa`; offline workout drafts and queue | W03 drafts, gym basements have bad signal |
| Tests | Vitest (domain rules), Playwright (acceptance flows) | A01–A05 automated |

### Folder structure

Marketing code stays where it was. App code is new and lives in its own folders so it never ships to marketing routes. Entries marked *(planned)* are added later in M0; remove the mark when the folder lands.

```
src/
  pages/          marketing pages: home/, signup/, LoginPage, LegalPage, NotFound
  components/     ui/ (Button, Logo, Container, SectionHeader, StatusPill) and gym/ (marketing illustrations)
  config/ data/ hooks/ lib/   marketing brand, content, motion hooks, formatting and scroll helpers
  app/            lazy entry (AppEntry), session (localStorage), SessionContext, guards (RequireArea, RequireCan, Can),
                  screens.ts (the screen type and registry) and screens/<area>.ts (every PLAN §4 screen: path, requirement IDs, permission, place in navigation; each area registers its own when it loads, so the member app never downloads the others),
                  navigation.ts (what each person sees, mobile bar, landing screen, raised action), AreaRoutes (routes built from the registry),
                  demoSignIn (sign in as a demo person; shared by login, signup and the role switcher), mode (demo flag),
                  ScreenStub (placeholder until a screen’s milestone), SubNav, demoAccounts (people who can log in; also read by the login page, so keep it tiny)
  api/            typed API functions and React Query hooks. context.ts re-resolves the caller from the database and checks permissions. Demo implementation now, HTTP later.
                  Hooks are split so each area downloads only its own: hooks.ts (the shell, Today), memberHooks.ts (the other member screens), trainerHooks.ts (the trainer app). Trainer APIs: trainer, book, clients, assignments, assessments, library, programs, templates, coachLog, review, schedule (all loaded on demand)
  demo/           db.ts (Dexie, one table per S07 record), seed.ts (pure, deterministic generator), simulate.ts (latency and failures), index.ts (ensureSeeded, resetDemo, runOnce, writeAudit)
  domain/         pure business rules, no React
    roles.ts        roles, areas, home path per role
    types/          S07 records as Zod schemas: common, core, billing, ops, training. Money is whole paise; dates are ISO strings
    permissions.ts  role × action → scope map, can(), canRefund() (S03)
    dates.ts audit.ts membership.ts   India-time dates, audit event builder, current membership and trainer assignment helpers
    checkin.ts credits.ts billing.ts metrics.ts reports.ts   added in the milestone that needs each (membership.ts gains the lifecycle in M3)
  test/           Vitest setup (fake IndexedDB, in-memory localStorage, no simulated delay)
  features/       one folder per area: member/ trainer/ desk/ owner/ admin/ (finance lives in desk/)
  design/         app-only pieces: Button3D, Skeleton, States (empty and error), StatusPills, Toast, Dialog, Avatar, DemoGate, DesignCheck (dev only)
    shells/         PlayShell (member and trainer), StaffShell (desk, owner, admin), AvatarMenu, BranchSwitcher and BranchContext, CommandPalette
e2e/              Playwright tests (trainer-*.spec.ts for the trainer screens, desktop-flows.spec.ts for every journey at 1440 and 768 px): marketing.spec.ts is the regression suite for the marketing site; pwa.spec.ts runs against a production build (npm run e2e:pwa)
scripts/          bundle-report.mjs, make-icons.mjs, serve-dist.mjs
```

**Bundle rule:** `App.tsx` loads `src/app/AppEntry.tsx` lazily and nothing else from the app. The home page is lazy too, so `/m`, `/login` and `/signup` don’t download it; `vite.config.ts` preloads it (with everything it imports) on `/` only, so `/` is not slowed down (measured: LCP 1744 ms vs 1728 ms before, Slow-4G profile with 4× CPU slowdown). React Query, Dexie, Zod, the seed generator and the shells must not appear in the bundles for `/`, `/signup` or `/login`. `npm run bundle-report` (after `npm run build`) fails if they do.

**Dependencies are pinned** to exact versions, each at least two weeks old when added. Vitest is on 3.x because Vitest 4 and later need Vite 6 or newer and the project is on Vite 5.


### Records beyond S07

These exist because the member app needs them. Each is a Zod schema in `src/domain/types/supporting.ts`, has a Dexie table, and is seeded for the sample members.

| Record | Why it is needed |
|---|---|
| `TrainerReview` | T06 and P04 need feedback the member can see (`shared_review`), notes the trainer keeps private (`private_note`), and the member’s own effort, recovery and obstacles check-in (`member_checkin`). One record with a kind keeps the history, with its author, in one place. `readByMemberAt` drives the “new review” card on Today. Members never see private notes. |
| `MemberSettings` | O04 and S04 let members choose which emails they get, and the app offers sounds (off by default) and haptics. Marketing consent is a `Consent` record, not stored here. |
| `BadgeAward` | A celebration should happen once, when a badge is first earned. The stored award is how the app knows a badge is new, and keeps its date. The badge rules are in `domain/badges.ts`. |
| `TrainerAvailability` | T04 and O01 book coaching against trainer availability, so the member needs open slots. This is the weekly pattern (weekday, start, end, branch). Leave and shifts arrive in M2. |
| `GymPolicies` | The booking, cancellation and streak rules are the gym’s choice, not constants. One row per gym: free-cancellation cutoff (12 hours), whether late cancels and no-shows use the credit (both yes), the streak threshold (75%), how far ahead members can book (14 days) and session length (60 minutes), and “Members can book sessions with other trainers” (off by default). The owner edits them in M4. |

Also added to existing records: `Invoice.placeOfSupply` (GST state code, decides CGST + SGST or IGST) and `Tenant.legalName` and `Tenant.address` (printed on tax receipts).

### Rules written down in M1 (steps 4 to 6)

Moved to [docs/milestones/M1.md](milestones/M1.md#rules-written-down-in-m1): the rules for lifecycle, check-in, credits and billing as the member app uses them.

### Responsive patterns (M1.5, for every area)

The full rules are in `CLAUDE.md` (“Responsive rules”). What was built and where:

- **Navigation by width.** Phone: bottom bar with the raised action. Tablet (640 to 1023 px): a rail 88 px wide with an icon and a short word, the raised action first as Button3D. Desktop (1024 px and up): a 256 px sidebar with the gym’s logo and name, the raised action as a full-width Button3D, the navigation, and the account menu at the bottom. `design/shells/AppNav.tsx` (`NavRail`, `NavSidebar`) is used by `PlayShell` and `StaffShell`. Screens can set a one-word `short` label in `screens.ts` for the rail. The workout session is a focus mode and hides the navigation at every width.
- **Content width.** `main` is capped at 1200 px; reading text at about 70 characters.
- **Sheet** (`design/Sheet.tsx`) replaces direct use of `Dialog`: panel (bottom sheet, then right-hand panel from 640 px) or confirm (bottom sheet, then centred dialog). Cancel session, Finish workout and Turn on auto-renew are confirmations; everything else is a panel.
- **ThreeZone** (`design/layout/`, M2): list, detail and a context panel from 1280 px (two zones from 768 px; phones stack in the screen). Trainer screens use it.
- **ListDetail**, **ResponsiveTable** and **StickyActions** (`design/layout/`) are ready for the trainer and staff screens. **Tooltip** and **useShortcut** are in `design/`.
- **Member screens on wide screens.** Today: two columns from 1024 px (workout, review and week strip left; streak, training sessions, next booking and membership right). Program: path left, the selected day’s preview right from 1024 px, no dialog, `?date=` in the address; phones and tablets open the preview in a sheet (the tablet content area is only about 600 px wide, too narrow for two columns). Workout session: exercise list left from 768 px, set logging in the centre, rest timer docked right from 1024 px; “n” and “b” move to the next and previous exercise. Progress: stats in a row from 768 px, charts in two columns, records and goals side by side. Bookings: from 1024 px booking is inline, trainer and day pickers left, times and confirmation right; tablets use the side panel. Membership: plan and actions left, invoices and payments right. Check-in pass: pass card with recent check-ins beside it. Me and Reviews: two columns. Receipt: a centred document.

### Patterns for the member app (from the Today design pass)

- **No uppercase labels and no dot separators** anywhere in the member app. Cards have sentence-case titles; a small date or context line goes above a page title; commas or separate lines replace “·”. A test checks computed text-transform and the text of every member screen.
- **The gym, not Ember:** the header, loading and error states show the gym’s logo (or its initials in a warm tile when there is none) and name, from `src/app/gymCache.ts`, written at sign-in and refreshed from the gym record, keyed by gym. `Tenant.logoUrl` is optional; the owner uploads one with Settings and logo in M4.
- **Warm surface for the thing to do, white for the rest;** coloured faces (mint, lilac) get rounded corners locally, and the lilac face uses dark text.
- **Celebrations** go through `celebrate()` in `src/design/celebrate.ts`: a buzz for every kind, and a lazy-loaded confetti burst (under 1 s, Ember, mint and lilac) for records and new badges only. Never where money or access is handled.
- **Space at the bottom:** member and trainer screens leave about 76 px between the last content and the raised button; a test at 390 px requires at least 40 px.

### Seeded training history and sample members

Moved to [docs/milestones/M1.md](milestones/M1.md#seeded-training-history-seed-versions-5-to-7) and [sample members](milestones/M1.md#sample-members).

### Permissions

One permission map in `domain/permissions.ts` (role × action × scope: own, assigned, branch, organisation, platform). It drives routes, navigation, buttons and API checks in demo mode. Cross-tenant and cross-branch access is denied by default and covered by tests (S03, A05).

**Client health data.** Assessments and progress photos are open to the assigned trainer and to the member. Owners and branch managers are denied by default and can be given “Can view client health and progress photos” (a per-person switch in `StaffLimits`, set by an owner, never for front desk or finance). Even then, photos need the member’s photo consent, branch managers stay within their branches, and private trainer notes stay trainer-only. Owners and branch managers can always see that an assessment exists and each goal’s status. Every view goes through `src/api/sensitive.ts` and writes an audit event (`assessment.view`, `photo.view`), including repeat views. A member looking at their own records is not audited (decided after M0).

---

## 6. Performance and quality budgets

| Measure | Target |
|---|---|
| Initial JS for `/m`, return visit (gzipped; the budget) | ≤ 170 KB (141.1 KB after M5). The report fails if trainer, desk, owner or admin code reaches it |
| First visit of `/m`, reported separately | 160.4 KB after M5. Includes one-time demo data generation (the seed generator, about 19 KB), which goes away with the real backend in M6B. Not a budget |
| Largest Contentful Paint, mid-range Android, 4G | ≤ 2.0 s |
| Interaction to Next Paint | ≤ 200 ms |
| Common views load (S06) | ≤ 2 s at p95 in demo |
| Lighthouse mobile | Performance ≥ 90, Accessibility 100, Best practices ≥ 95 |
| Layout | No horizontal scroll at 360, 390, 768, 1024, 1440 px |
| Motion | Everything works with reduced motion; animations ≤ 400 ms except celebrations (≤ 1.6 s, skippable) |

---

## 7. Milestones

Each milestone ends with: typecheck and build pass, unit tests for any new domain rules, Playwright tests for the milestone’s flows, a check at 390 px and 1440 px, and an updated checklist here.

The detail of each milestone, step by step, is in `docs/milestones/`. Read the file for the area you are working on; this list is the checklist.

### M0 · Foundation

Build notes: [docs/milestones/M0.md](milestones/M0.md)

- [x] Add `/app` role routing (lazy, per area); marketing pages stay in `src/pages/`
- [x] Domain types for every S07 record
- [x] Demo database (Dexie), seed generator, reset control, latency and failure simulation
- [x] Permission map and route guards (`member.list` is separate from `member.read`, so members cannot browse the member list)
- [x] Design additions: `Button3D`, shells, skeletons, toasts, empty states, status pills, ⌘K palette
- [x] Login: members by phone + OTP or email + password, staff by email + password, “Try as…” picker, role switcher
- [x] PWA setup
- **Done when:** each role lands on its own home inside its shell, on phone and desktop. ✔ `e2e/m0.spec.ts`

### M1 · Member app (R05)

Build notes: [docs/milestones/M1.md](milestones/M1.md)

- [x] Today (step 4)
- [x] Program path (step 5)
- [x] Workout session with logging, drafts, substitutions, rest timer, idempotent submit (step 6)
- [x] Workout complete celebration and badges (step 7)
- [x] Progress charts, PRs, goals (step 8)
- [x] Bookings with credits and policy (step 9)
- [x] Membership, renew, invoices and receipts (step 10)
- [x] Check-in pass (step 11)
- [x] Me: consent, preferences, data requests (step 12)
- [x] M1 acceptance (step 13)
- **Done when:** a member can log 10, 10, 8 reps against 3×10 and see it in progress (P03). ✔

### M1.5 · Responsive pass (all areas)

Build notes: [docs/milestones/M1.md](milestones/M1.md) (M1.5 is at the end of the file)

- [x] Shared pieces: nav rail and sidebar, `Sheet`, `ListDetail`, `ResponsiveTable`, `Tooltip`
- [x] Rules recorded in `CLAUDE.md` (Responsive rules) and in the patterns section above
- [x] Member screens converted to the three layouts
- [x] `e2e/responsive.spec.ts`: navigation, content width, touch targets and sheets at five widths
- [x] `e2e/desktop-flows.spec.ts`: the M1 journeys at 1440 and 768 px
- [x] Contact sheets at 390, 768 and 1440 px reviewed
- **Done when:** every member screen follows the rules at 360 to 1440 px and the full suites pass. ✔

### M2 · Trainer app (R04)

Build notes: [docs/milestones/M2.md](milestones/M2.md)

- [x] Foundations (step 1): rosters in the seed, rules behind Today, trainer API, `ThreeZone` layout
- [x] Today dashboard (T07)
- [x] Clients and client profile with authorship (step 2)
- [x] Assessment and goals (step 3)
- [x] Exercise library (step 4)
- [x] Program builder, templates, preview, publish as version (step 5)
- [x] Coach-led logging (T05)
- [x] Review and follow-up (T06, P04)
- [x] Schedule, availability, attended and no-show (O01, O02, T04, M06)
- [x] **M2 acceptance** (`e2e/m2-acceptance.spec.ts`, at 390 and 1440 px)
- **Done when:** a new plan version leaves earlier prescriptions and logs intact, and trainer transfer (A02) works. ✔

### M3 · Front desk and finance (R03)

Build notes: [docs/milestones/M3.md](milestones/M3.md)

- [x] Step 0: foundations
- [x] Step 1: Check-in (M05)
- [x] Step 2: New member wizard (T01, M01, M03, O03). **Checkpoint 1**
- [x] Step 3: Member profile and lifecycle (M02, M03, A02)
- [x] Step 4: Money at the desk (M03, O04, M04, M06)
- [x] Step 5: Bookings calendar by trainer and room, conflict-safe (A03)
- [x] Step 6: Finance: invoices, payments, refunds, reconciliation, CSV, day close. **Checkpoint 2**
- [x] Step 7: Acceptance A01, A03 and A04
- **Done when:** A01, A03 and A04 pass end to end.

### M4 · Owner and branch manager (R02)

Build notes: [docs/milestones/M4.md](milestones/M4.md)

- [x] Step 0: Foundations and strict acceptance
- [x] Step 1: Dashboard (O06, O07)
- [x] Step 2: Reports and CSV (O06, O07), cash day close. **Checkpoint 1**
- [x] Step 3: Plans and pricing (M01)
- [x] Step 4: Policies
- [x] Step 5: Staff, roles and branches. **Checkpoint 2**
- [x] Step 6: Communications (O04): templates and the delivery log with retry
- [x] Step 7: Member import (S01)
- [x] Step 8: Subscription (S02), audit log (S05), settings with the logo. **Checkpoint 3**
- [x] Step 9: Acceptance: a branch manager sees only their branches everywhere, including exports
- [x] App invites for imported members (S01)
- [x] Sample Pulse Fitness logo (seed v26)
- **Done when:** a branch manager sees only their branches everywhere, including exports. ✔

### M5 · Platform admin (R01, S01, S02, S05)

Build notes: [docs/milestones/M5.md](milestones/M5.md)

- [x] A second demo gym, Lotus Strength Club (built on first open)
- [x] Tenants list (R01, S01)
- [x] Tenant detail
- [x] Subscription states enforced in the gym’s app (S02)
- [x] SaaS plans and limits (S02)
- [x] Support access (R01, S05)
- [x] A05 acceptance: isolation between two gyms (`api/a05Acceptance.test.ts`)
- Backup restore cannot be shown in demo mode: moved to M6B
- **Done when:** support access expires automatically and every action is in the audit log. ✔
- **Checkpoint 4** sheets in `docs/checkpoints/m5/`

### M6 · Demo release hardening

Build notes: [docs/milestones/M6.md](milestones/M6.md)

- [x] Upgrade to Vite 6 and Vitest 4 (Vite 6.4.6, Vitest 4.1.12, plugin-react 4.7.0, PostCSS 8.5.33)
- [x] Acceptance suite A01–A05 green in demo mode: `npm run acceptance` (A05’s backup restore moves to M6B)
- [x] Lighthouse measured and saved for `/`, `/login`, `/m`, `/t`, `/desk` and `/owner`: `npm run lighthouse`, reports in `docs/lighthouse/` (all 100 and 100)
- [x] Safari: a WebKit project runs the A01 journey, the member workout, desk check-in and the owner dashboard at 390 and 1440 px: `npm run e2e:webkit`
- [x] Keyboard and screen-reader pass: axe on every screen at 390 and 1440 px (serious and critical fail), manual checklist in `docs/a11y-manual-check.md`
- [x] Plain-language copy pass: the writing rules as tests over the source and over every screen; no internal terms on screen
- [x] Demo guide (six scenarios, `/demo`) and a presenter reset button, separate and confirmed
- [ ] Final Vercel deploy: the preview is built from branch `m6-release`; live checks (`npm run verify:deploy`) wait for a protection bypass token; promotion to production waits for approval
- **Done when:** the demo is deployed, the A01–A05 suite is green in demo mode, and the Lighthouse reports are saved in `docs/`.

### M6B · Real backend

The audit, decisions, schema and server layout are in [docs/BACKEND.md](BACKEND.md). Work is on branch `m6b-backend`; the demo keeps working at every step.

- [x] Step 1: backend plan written (`docs/BACKEND.md`)
- [x] Step 2: crypto-random QR tokens (new and imported members)
- [x] Step 3: repository interfaces with Dexie as the first implementation, contract tests (`src/api/repo/contract.ts`) and a ratchet test (`src/api/repoBoundary.test.ts`)
- [x] Step 4: identity (`context.ts`, `memberInvites.ts`) on repositories. Return-visit JS grew 1.0 KB gzipped per area (`/m` 145.0 to 146.0 KB of 170 KB); revisit when more ports land
- [x] Step 5: check-in and pass on repositories (no further bundle growth: `/m` 146.0 KB, `/desk` 151.4 KB return visit)
- [x] Step 6: app invitation tokens are 130 random bits (not a hash of the member id); `policies.ts`, `desk.ts` and `member.ts` on repositories (`/m` 146.2 KB return visit)
- [x] Step 7: server skeleton: `server/` with its own package.json and lockfile, Fastify with `/healthz`, Postgres 17.6 in Docker with the roles `ember_owner` and `ember_app`, a pg-boss smoke test, dependencies pinned
- [x] Step 8: Drizzle migrations for 25 tables (the ports’ tables plus classes, class_series, waitlist_entries, leads, lead_events) and RLS (`ENABLE` and `FORCE`, policy on `current_setting('app.gym_id')` set per transaction), append-only audit and credit ledger, two SECURITY DEFINER lookups; `rls.test.ts`
- [x] Step 9: the existing contract suite (`describeRepoContract`) green on Postgres, unchanged (24 cases), plus a round-trip test. Server: 51 tests. **Done before converting any more files**
- [ ] Convert the rest of `src/api/` to repositories (members, memberships, billing, credits, bookings, training), one aggregate at a time, each adding its repository to Dexie, Postgres and the contract suite; the ratchet test lists what is left
- [ ] Auth on the server
- [ ] First slice over HTTP (identity, members, check-in) behind a flag
- [ ] Transaction-heavy modules with concurrency tests (billing, credits, bookings)
- [ ] Reports and dashboard as SQL
- [ ] Jobs (membership transitions, credit expiry, reminders, email outbox, support expiry), photo storage, gateway webhook
- [ ] Backup-restore check (A05): a restore in a test environment
- [ ] MFA for owners and platform admins (S04)
- [ ] Switch from the demo API to HTTP (the same signatures in `src/api/`)
- [ ] Upgrade `react-router-dom` from 6.30.6 to `^7.18.8` (separate major-version task: resolves the remaining high advisory in `react-router`; deferred because 6.x → 7.x is a breaking change and the SSR hydration / `redirect()` / open-redirect vectors are unused or guarded to internal paths in the current SPA)

### M7 · Product polish and retention

Product plan: [docs/PRODUCT_PLAN.md](PRODUCT_PLAN.md) (wins over older docs on product and UX; the architecture rules in `CLAUDE.md` still apply). Build notes: [docs/milestones/M7.md](milestones/M7.md). Work is on one branch per phase (`m7-phase1-polish`, …); nothing is pushed to `main` without approval.

**Phase 1: polish and foundations** (branch `m7-phase1-polish`)
- [x] Step 1: UX rules in `CLAUDE.md`
- [x] Step 2: naming and member navigation (Home · Plan · Book · Progress · Me); Book holds personal training
- [x] Step 3: presenter mode (demo controls hidden by default)
- [x] Step 4: shared `Stat` with trends, on the owner dashboard and member Progress
- [x] Step 5: copy pass on member and trainer screens
- [x] Step 6: member Home hero and compact rows, goal on Home
- [x] Step 7: Progress restructure (summary, Body · Training · Reviews, top 5 records)
- [x] Step 8: Exercises as a category grid with search
- [x] Step 9: owner “Needs attention” as action cards
- [x] Step 10: after screenshots (`docs/checkpoints/m7-phase1/after/`, contact sheet in `contact/`), full checks, notes
- **Done when:** member Home fits in about 1.5 phone screens, no internal terms on member screens, no demo controls with presenter mode off, Progress is at most 2 screens before the tabs.

- [x] Phase 2 item 1: notifications inbox (all roles, Dexie & Postgres repos, Drizzle migration, events & shell bell)
- [x] Phase 2 item 2: WhatsApp links & templates (communications repos, wa.me helper & templates, desk/owner actions)
- [ ] Phase 2: member photos, richer seed
- [ ] Phase 3: retention engine (at-risk score, nudges, freeze instead of quit, owner Retention screen)
- [ ] Phase 4: floor slot booking, check-out, crowd meter
- [ ] Phase 5: classes and waitlists (was in Release 2)
- [ ] Phase 6: leads, trials, referrals (was in Release 2)
- [ ] Phase 7: engagement (challenges, streak milestones, share card, first day, client wins)
- [ ] Phase 8: multi-branch comparison, set-up checklist, final demo scenarios

### M8 · Release 2

Classes and waitlists and leads and trials are built in M7 phases 5 and 6, with their reports (leads and conversions, class utilisation as attended seats over offered seats, class no-shows: O06, O07).

- [ ] Equipment and incidents · [ ] Notification settings · [ ] Advanced analytics · [ ] Automated reconciliation

---

## 8. Decisions

**Confirmed**

| Decision | Choice |
|---|---|
| Backend | Demo mode first (seeded IndexedDB behind the typed `src/api/` layer); real backend later |
| Member login | Both: phone number + OTP, and email + password |
| Mascot | No mascot; use effects only (3D buttons, path, celebrations, streaks, haptics) |
| Message channels | Email only |

**Confirmed for the real backend (M6B)**

| Decision | Choice |
|---|---|
| Naming | `tenantId` in TypeScript, `gym_id` in SQL; the repository layer maps between them |
| Identity | One identity across gyms. The gym comes from the URL (`/g/:slug`, a subdomain later). A gym picker only when an identity belongs to more than one gym and there is no slug |
| Server | Fastify, Postgres with Drizzle, pg-boss. AWS (RDS and a container service) for the server; the web app stays on Vercel |
| Encryption and files | RDS encryption at rest for launch. Assessments: restricted row-level security and an audit event for every staff view; health text goes through `seal()` and `open()` so column encryption can be added later. Photos: a private S3 bucket with signed URLs |
| First migration | Includes classes, class series, waitlist entries, leads and lead events. Equipment and incidents are deferred to M7 |

**Confirmed after M0**

| Decision | Choice |
|---|---|
| Owner access to assessments and progress photos | Denied by default. An owner can switch on “Can view client health and progress photos” for an owner or branch manager (never front desk or finance). Every view of an assessment or photo by staff or a trainer is written to the audit log; members’ views of their own records are not. Owners always see that an assessment exists and each goal’s status. |
| React Router | Stay on 6.x, upgraded from 6.28.0 to 6.30.6 (exact pin). The two moderate advisories that remain affect all of 6.x through 7.17 and need the v7 jump: they concern server-side rendering, which we do not use, and open redirects via `<Link>`/`navigate`, where we only navigate to our own paths (the login return address is checked against the person’s own area). |
| Reviews and check-ins | A Reviews section inside Progress, not in the avatar menu. Today shows a card when a trainer shares a new review. |
| Button colours | Coloured faces stay. Ember is `#D14000` (white text 4.7:1). Mint and lilac keep dark text. The marketing site’s orange (`.clay-ember`) uses the same shade family. |
| Unknown email or phone at login | No error. “This demo uses sample accounts. Pick one below to explore.” and the “Try the demo as” picker is highlighted. |
| Vite 6 and Vitest 4 | Done in M6. Six moderate advisories remain, none in code that ships: `glob` and `minimatch` inside `workbox-build` (the service worker is built at build time) and React Router 6.x (see above). |
| `npm audit` (Dec 2026) | `cross-spawn` critical advisory fixed via `npm audit fix` (only `package-lock.json` updated). 7 advisories remain (1 high, 6 moderate). **High:** `react-router` / `react-router-dom` (6.30.6, open redirect via backslash/tab, SSR `deserializeErrors()` injection, `matchPath` ReDoS) — ships to the browser, though SSR/hydration and `redirect()` are unused and navigation is restricted to internal paths; tracked as a separate later upgrade task to `react-router-dom@^7.18.8` (major jump). |

**Still to confirm (defaults in use)**

| Decision | Default |
|---|---|
| Staff login | Email + password; MFA for owners and platform admins (S04), built in M6B with the real backend |
| Sounds | Off by default |
| Payment gateway | Razorpay-style flow simulated in demo |
| Languages | English first, structure ready for Hindi |
| Launch gyms, peak load, retention, policies | From the requirements’ sign-off list; seed uses sensible defaults |

**Decisions (raised during M0; the M2 ones were confirmed after M1.5)**

| Question | Default in use / decision |
|---|---|
| Finance staff work in `/desk` but cannot check members in. Where do they land? | On Invoices and payments. |
| Platform administrators see no gym records. | Done in M5: support access is a time-limited, reasoned, read-only, audited grant, announced to everyone in the gym. |
| GST place of supply and rates | Branch state for in-gym services (CGST + SGST), 18%, SAC 999723. GST rules to be confirmed by the gym’s accountant before launch. |
| Lighthouse (performance 90, accessibility 100) | Measured in M6 on a return visit, mobile settings, median of three: performance 100 and accessibility 100 on `/`, `/login`, `/m`, `/t`, `/desk` and `/owner` (`docs/lighthouse/`). Bundle budget for `/m` is met: 141.1 KB of 170 KB on a return visit after M5. The first visit (160.4 KB) includes one-time demo data generation and is reported, not budgeted (decided after M5). The workout API (which uses Zod) is loaded on demand with the program and workout screens, so it stays out of every area’s first download. |
| Retention of member records, including assessments withdrawn by consent | Kept, hidden from all staff, until the retention period ends or the member asks for deletion. Retention policy to be confirmed with the gym’s accountant and legal adviser (GST record-keeping, Digital Personal Data Protection Act 2023). |
| Proration and credit-note treatment (M3) | An upgrade credits the unused days of the old plan pro rata on its pre-tax price and invoices the difference. The credit is issued as a GST credit note linked to the original invoice, not netted silently. A downgrade (the credit is more than the new plan’s price) is not refunded automatically: it takes effect at period end. **Proration and credit-note treatment to be confirmed with the gym’s accountant.** |
| Invoice numbering format (M3) | Consecutive and unique within each financial year (April to March), at most 16 characters, a per-branch prefix, for example `PFAND/26-27/0001`; credit notes have their own series; allocated inside the invoice’s transaction. **Invoice numbering format to be confirmed with the gym’s accountant.** |
| Cancellation (M3) | No automatic refund. Access continues until the effective date. The desk sees what the member may be eligible for under policy, with “Request refund”. **Confirmed.** |
| Refund requests (M3) | The desk can’t approve refunds. “Request refund” puts a request (amount, reason, member, invoice) in a finance queue, where finance or the owner approves or rejects it. Both steps are audited. **Confirmed.** |
| Shared phone numbers and emails (M3) | A phone number or email can belong to more than one member (a parent and a child). Registration warns and records the choice; login, after the password or the code, asks “Which profile?” (name and initials) and signs in to the one chosen; the avatar menu has “Switch profile” for those members. The seed has Meena and Aarav Ramaswamy on one number and one email. **Confirmed.** |
| Leads (M3) | The new member wizard has a duplicate check and a lead-source field. The leads list stays in M7. **Confirmed.** |
| Day close (M3) | Closing a day locks that day’s cash records; corrections are new entries. Only the owner can reopen a closed day, with a reason, and it is audited. **Confirmed.** |
| Rooms (M3) | `Booking.roomId` is optional and only conflict-checked when set. **Confirmed.** |
| Trainer leave and existing bookings (M2) | Leave blocks new bookings. Bookings that clash show as conflicts for the trainer and the front desk. Either can reschedule or move the session to another trainer; the member gets an email and the credit is not affected. **Confirmed.** |
| Private notes after a trainer transfer (M2) | They stay with their author. A new trainer never sees a previous trainer’s private notes. **Confirmed.** |
| Assessment consent withdrawn (M2) | New assessments are blocked and existing ones are hidden from all staff, trainer included, who see “Assessment consent withdrawn”. Records are kept until the retention period ends or the member asks for deletion. **Confirmed.** |
