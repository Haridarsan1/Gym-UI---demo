# Ember product plan: from "correct admin tool" to "the gym app people want to open"

Status: approved direction, 3 Dec 2026. Owner: Hari Darsan C.
This file is the source of truth for the next stage of work (milestone **M7, Product polish and retention**).
Read it together with `docs/REQUIREMENTS.md`, `docs/PLAN.md`, `docs/BACKEND.md` and `CLAUDE.md`.
Where this file and an older doc disagree on **product or UX**, this file wins. `CLAUDE.md` architecture
rules (repositories, permissions, idempotency, tests) still apply to everything here.

---

## 1. Who we build for

**Buyer:** the owner of a gym with **one or more branches** in India (single neighbourhood gym up to a
small chain of 3–10 branches). Language: **English only** for now.

**The promise (our positioning):**

> **Ember stops members leaving silently.**
> Members book a slot at any branch and see their progress. Trainers catch a client slipping in week 2,
> not month 3. The desk checks people in and out in seconds. The owner sees every branch, every rupee
> due, and every member at risk, in one place, and acts with one tap.

Every feature we build must make one of these sentences more true. If a feature doesn't, we cut it or
leave it for later.

### What each role must get from the app

| Role | Their question | Ember's answer |
|---|---|---|
| Member | "Am I getting fitter? Is my money worth it? When can I go?" | Goal progress on Home, slot booking at any branch, live crowd meter, streaks and challenges, plan and history in one place |
| Trainer | "Less admin, happier clients, look good to the owner" | "Start here" top 3, assign a workout in 2 taps, one-tap nudges, client wins, a monthly scorecard |
| Front desk | "Get through the rush with no mistakes" | Check-in and check-out in one scan, member photo, today's arrivals, WhatsApp buttons, a daily task list |
| Owner / branch manager | "Am I making more money? Who is leaving?" | Comparison with last month, the at-risk list with the money at stake, alerts with action buttons, all branches in one view |

---

## 2. The five product pillars

1. **Retention engine:** at-risk score, automatic nudges, renewal reminders, freeze instead of quit, exit reasons, win-back.
2. **Booking:** gym-floor slots at any allowed branch, classes and waitlists, PT sessions (exists), check-in **and check-out**, live crowd meter.
3. **Training:** plans, logging, progress, goals (exists), plus streaks, challenges, wins, a first-day experience.
4. **Money:** dues, GST invoices, payments, renewals, collections across branches (exists; add actions and comparisons).
5. **Multi-branch control:** one dashboard, branch comparison, staff and roles, branch switcher everywhere (exists; polish).

---

## 3. Design principles (apply to every screen, every phase)

These rules fix what makes the app feel heavy today. Add them to `CLAUDE.md` under a "UX rules" heading.

1. **One main action per screen.** Each Home has one "do this now" card, visually stronger than the rest (like today's dark workout card). Everything else is secondary.
2. **Numbers first, words second.** A card shows a big number or status, an icon, and a label of at most ~6 words. Explanations go behind an info tap (ⓘ), a sheet, or a tooltip, never as a paragraph on the card.
3. **Copy budget.** Card subtitle ≤ 60 characters. Empty-state text ≤ 2 short sentences. No sentence explains how a chart is calculated on the main screen (move it to ⓘ).
4. **Summaries, then "See all".** A Home or overview never shows more than 3–5 items per list. Long lists (exercises, records, members) live on their own screen with search and filters.
5. **Always say what changed.** Every key number shows its trend against the previous period (▲ 12% vs last month), in green or red.
6. **Alerts are actions.** "19 memberships end soon" comes with a button that does the work ("Remind all 19"), not "See the report".
7. **Celebrate.** Finishing a workout, a new personal record, a streak milestone, a goal reached, and a member saved (for staff) get a celebration moment (existing confetti and effects). Keep it short and skippable.
8. **No dead ends.** Every empty state gives a next step ("No plan yet → Try today's starter workout", "No check-ins yet → Scan the first member").
9. **Faces, not just names.** Members show a photo (or coloured initials) everywhere staff see them: desk search, lists, trainer client rows.
10. **Plain words.** No internal terms in member-facing text: no "version 2", "PT", "ledger", "idempotent", "gateway event". Use "Updated plan", "Personal training", "Sessions left".
11. **Thumb first.** Member and trainer screens are designed at 360–412 px first. Primary buttons sit in the bottom half. Touch targets ≥ 44 px (already a rule).
12. **Fast.** Any screen shows real content (or a skeleton) within 1 s on a mid-range Android. No full-screen spinners.

### Visual direction (keep Ember, make it livelier)

- Keep Ember colours and soft-3D buttons. Reduce the "wall of beige cards": vary card weight (hero dark card, normal card, flat list rows) so hierarchy is visible.
- Use the accent colour for one thing per screen: the main action.
- Category colours for workouts and classes (strength, cardio, mobility, class) as small chips or icons, consistent everywhere.
- Hero areas may use illustrations or gradients. **Never** use photos of real public figures. Stock-style gym photos are allowed only from licensed sources already in the repo.
- Move the dark-mode toggle out of the member header into Me → Preferences. The header shows: gym logo, notifications bell, avatar.

---

## 4. Global changes (do first, they touch every role)

### 4.1 Naming

| Today | New name | Where |
|---|---|---|
| Tab "Home", page "Today" | **Home** (tab and page) | Member |
| Tab "Train", page "Program" | **Plan** | Member |
| Tab "Discover", page "Workout Studio" | **Book** (slots, classes, PT) | Member: Discover is replaced, see 6.1 |
| Exercise library (inside Discover) | **Exercises**, opened from Plan and from a workout | Member |
| Tab "Progress" | **Progress** | Member |
| Tab "Profile", page "Me" | **Me** | Member |
| "PT Bookings" | **Personal training** | Member |
| "Current plan, version 2" / "Earlier plans (1)" | "Updated 20 Nov by Coach Meera" / "Previous plans" | Member |
| "3D Overview" + "Start workout" | One **Start workout** button; the 3D overview opens from inside the workout | Member |

Member bottom tabs become: **Home · Plan · Book · Progress · Me** (5 tabs).

### 4.2 Notifications inbox (all roles)

- A bell with an unread count in every shell header; an inbox screen; mark one or all as read; tap opens the related screen.
- Events (create from existing actions):
  - Member: booking confirmed, cancelled or reminder (2 h before), plan published, review shared, renewal due (10, 3, 0 days), invoice overdue, waitlist spot offered, challenge progress, "we missed you" nudge.
  - Trainer: client logged a workout, client missed 2 in a row, new client assigned, credits expiring, client hit a PR or a goal.
  - Desk: refund decided, booking made at your branch, follow-up due today.
  - Owner / manager: daily summary (yesterday's check-ins, collections, members saved), at-risk spike, large refund requested.
- New repository port `notifications` (list for user, unread count, mark read, add) in Dexie **and** Postgres implementations, contract tests, and a Drizzle migration.
- Each notification also has a "Send on WhatsApp" capability for staff-triggered messages (see 4.3); member notifications in-app only for now.

### 4.3 WhatsApp links (no paid API yet)

- A helper `whatsappLink(phone, text)` that returns `https://wa.me/91XXXXXXXXXX?text=<encoded>`.
- Message templates live with the existing email templates (owner → Communications), with variables (`{name}`, `{plan}`, `{ends_on}`, `{amount}`, `{link}`, `{branch}`, `{gym}`).
- Used by: dues reminders, renewal reminders, at-risk nudges, lead follow-ups, booking confirmations sent by the desk, win-back offers.
- Log each send in the audit or communications log as "WhatsApp opened by <staff>" (we can't know if it was actually sent).
- Later (backend phase), an `MessageChannel` interface with `email` and `whatsapp` providers, so the WhatsApp Business API plugs in without rewriting callers.

### 4.4 Presenter mode (hide engineering from the demo)

- Move all "Demo controls" (make payments fail, replay a gateway event, simulate, and so on) behind a **presenter mode** switch: off by default, toggled from the login page's demo guide or with a keyboard shortcut (e.g. `Shift+P` three times).
- When off, no screen shows event ids, "demo gateway" wording, or test toggles.
- The demo guide's scenarios keep working.

### 4.5 Member photos

- Members have an optional profile photo (taken at the desk during New member, or uploaded by the member in Me).
- Shown in: desk check-in result (large, for face verification), desk search, members list, trainer client rows, owner at-risk list.
- Fallback: coloured initials (exists).
- Seed: generated illustrated avatars, **not** photos of real people.

### 4.6 Trends on every key number

- A shared `<Stat value trend previous period>` component: big number, ▲/▼ percentage against the previous equal period, green or red (red for "bad" direction, which depends on the metric: dues up is red).
- Use on owner dashboard, reports, trainer scorecard, member key stats.

---

## 5. Pillar specs: new modules

### 5.1 Retention engine (the core differentiator)

**At-risk score (pure function in `packages/shared/src/domain/retention.ts`, unit-tested):**

Inputs per active member: last visit date, visits in the last 14 and previous 14 days, missed bookings (no-shows) in 30 days, workouts missed in 14 days, days until membership ends, overdue dues, auto-renew on or off, has a trainer.

Output: `{ level: "ok" | "watch" | "at_risk" | "critical", reasons: string[] }`. Suggested rules (tune later, keep them in one config object, editable later by the owner in Policies):

| Signal | Points |
|---|---|
| No visit for 7–13 days | +2 |
| No visit for 14+ days | +4 |
| Visits in last 14 days < 50% of previous 14 | +2 |
| 2+ no-shows in 30 days | +1 |
| Membership ends within 14 days and auto-renew off | +2 |
| Overdue dues | +1 |
| No trainer and no plan | +1 |

Levels: 0–1 ok, 2–3 watch, 4–5 at risk, 6+ critical. Reasons are short human strings ("No visit for 16 days", "Ends in 9 days").
Frozen members are never at risk.

**Automatic nudges (playbook):**

| When | What | Who |
|---|---|---|
| Day 7 without a visit | In-app nudge to member: "We missed you. Book a slot for tomorrow?" with a Book button | Automatic |
| Day 10 | Task for the trainer (or desk if no trainer): "Call or WhatsApp Rohan" with the template prefilled | Task in their Today list |
| Day 14 | Owner and manager see the member in the at-risk list with "Offer a freeze" and "Send offer" actions | Owner |
| Renewal: 10, 3, 0 days before end | Member notification and a WhatsApp task for desk with pay link | Automatic plus desk task |
| 30 days after expiry | Win-back offer task (template with discount allowed by Policies) | Desk or owner |

Demo mode: the "jobs" run when the app opens (lazy), the same pattern as existing lazy transitions, behind a `runRetentionJobs(now)` service so the server can call it from pg-boss later.

**Freeze instead of quit:**
- Member: Me → Membership → "Pause or cancel". The first screen offers a freeze (dates, reason) per gym policy. Cancel is still possible (2nd step) and asks for an exit reason (moving, cost, no time, injury, not seeing results, other).
- Freeze request goes to the desk queue for approval (or auto-approves if the policy says so).
- Exit reasons feed an owner report.

**Owner retention screen (`/owner/retention`, also a card on the dashboard):**
- Top: "At risk: 23 members, ₹1,42,000 of renewals" with trend vs last month.
- **Members saved this month**: at-risk members who visited again or renewed after a nudge, plus the revenue kept. This is the number that sells Ember.
- List grouped by level, with photo, reasons, trainer, branch, last visit, and actions: WhatsApp, assign to trainer, offer freeze, mark contacted.
- Filters: branch, trainer, level.

### 5.2 Booking: floor slots, check-out, crowd meter

**Floor slots (new):**
- Each branch has **floor capacity per hour** (Owner → Branches; default e.g. 40) and opening hours (exists).
- Members book a 1-hour (configurable 60/90/120 min) floor slot at **any branch their plan covers** (plan branch coverage already exists: "Every branch" plans allow any branch, otherwise home branch only).
- Policy (Owner → Policies): "Booking required" or "Booking optional" (walk-ins allowed); cancel cutoff; no-show rule (counts toward at-risk, optional block after N no-shows).
- Booking screen: pick branch (defaults to home or last used), then a day strip, then hourly slots showing how full each is (Quiet / Busy / Full, with a bar), then confirm. Suggest a quieter alternative when a slot is busy ("6 pm is busy, 8 pm is quiet").
- Concurrency: the same rule as PT bookings (A03); capacity must never be exceeded by two members booking the last spot at once. Postgres: count with a row lock on a per-branch-hour counter, or a constraint-backed approach, plus a contract test.
- Visit-based plans: a floor booking does not consume a visit; the check-in does (existing rule).

**Book tab (member) shows, in order:**
1. "Your next booking" card (any type) with Add to calendar (.ics) and cancel.
2. Gym floor: branch selector, live crowd meter, today and tomorrow's slots.
3. Classes (5.3).
4. Personal training (existing PT booking, moved here).

**Check-out (new):**
- Desk: scanning a member who is already checked in at that branch asks "Check out Arjun?" (one tap). A "Who's inside" list on the check-in screen with "Check out" per row.
- Member: "I'm leaving" button on the pass screen while checked in.
- Automatic check-out after N hours (policy, default 3 h) by the retention or lazy job; marked as auto.
- A check-out never affects visits or credits.

**Live crowd meter:**
- People inside now = check-ins without check-out (excluding auto-checked-out).
- Shown to members on Home (small chip: "Andheri: Quiet, 18 inside") and on Book; to desk on the check-in screen; to owner per branch on the dashboard.
- "Usually busy at…" hint from the existing peak-hours data.

### 5.3 Classes and waitlists (O01, O02)

Tables already exist in the Postgres schema (`classes`, `class_series`, `waitlist_entries`). Build:
- Owner/manager: create a class series (name, category, trainer, branch, room, weekday and time, duration, capacity, waitlist on or off, entitlement: plan includes classes or uses class credits).
- Member: browse (by day, branch, category), book, cancel, join waitlist; spot offered → notification with "Accept within 2 h".
- Trainer: class roster for today, mark attended or no-show.
- Desk: class check-in from roster.
- Reports: class utilisation (attended / offered seats), no-shows (O06, O07).
- Seed: 8–12 recurring classes per branch (Yoga, Zumba, HIIT, Spin, Strength circuit) with realistic fill.

### 5.4 Leads and trials (O03)

Tables exist (`leads`, `lead_events`). Build:
- Desk and owner: **Leads** board with stages: New → Contacted → Trial booked → Trial done → Joined / Lost. Kanban on desktop, list with stage filter on phone.
- Lead: name, phone, source (walk-in, Instagram, Google, referral, website, other), interest (plan or class), assigned staff, next follow-up date, notes timeline.
- Actions: WhatsApp, call (tel: link), book a trial (creates a floor or class booking for a trial pass), convert to member (opens New member prefilled, with duplicate check, preserves history), mark lost (reason).
- Referral: each member has a referral code or link in Me; using it creates a lead with source "Referral: Arjun Kumar". Owner can set a reward (free week) in Policies; reward is recorded, applied manually by desk for now.
- Website "Start free trial" on the marketing page can create a lead in demo mode.
- Reports: funnel by source, conversion rate, average days to join.

### 5.5 Engagement: streaks, challenges, wins, first day

- **Streaks** exist; keep weekly streaks, add milestones (4, 8, 12, 26, 52 weeks) with a celebration and a badge.
- **Monthly challenges** (owner creates or picks a preset: "12 visits in December", "Try 3 classes", "Log 10 workouts"). Members opt in; progress ring on Home; optional branch leaderboard showing first name and initial only, opt-in. Completion gives a badge; owner can attach a reward (recorded only).
- **Shareable workout card**: after Workout complete, a "Share" button renders an image card (gym logo, workout name, duration, volume, streak) and opens the phone share sheet (Web Share API with an image; fallback: download).
- **Goal on Home**: the member's active goal with progress ("Reach 78 kg: 75% · 1.1 kg to go") on Home, tap to Progress.
- **First-day experience** (members with no plan yet, like Sneha):
  1. Welcome sheet on first login: goal (lose weight, build muscle, get fit, other), experience, days per week, preferred time. Saves to the member record and pre-fills the trainer's assessment.
  2. Home shows a **starter workout** (from a gym template matching the goal) until the trainer publishes a plan, plus "Book your first slot" and "Meet your trainer" (books an intro PT or assessment session).
  3. Trainer gets "New client: Sneha wants to build muscle, 4 days a week" in their inbox.
- **Wins for staff**: trainer Today shows "Client wins this week" (PRs, goals reached, streak milestones) with a one-tap "Congratulate" (sends an in-app message to the member).

---

## 6. Screen-by-screen plan per role

Legend: **Keep** (leave as is), **Change** (polish), **New**.

### 6.1 Member (phone first)

**Home** (Change)
- Header: gym logo, bell, avatar. Greeting with first name.
- **One hero card**, chosen by priority:
  1. Checked in now → "You're in at Andheri · 45 min" + "I'm leaving".
  2. Workout today → existing dark workout card, single "Start workout" button.
  3. Booking within 3 h → booking card with directions to branch.
  4. No plan → starter workout card (5.5).
  5. Rest day → "Rest day. Next: Push, tomorrow" + "Book a slot".
- Below, compact rows (not big cards): goal progress, this week (streak ring, compact), next booking, challenge progress, crowd meter chip for home branch.
- Membership status shows **only** when attention is needed (ends ≤ 14 days, dues, frozen), as a coloured banner with "Renew" or "Pay".
- Review from coach: a compact row with an unread dot, not a full card.

**Plan** (Change, was Program)
- This week's days as today (keep the timeline), header simplified: plan name, "Updated 20 Nov by Coach Meera", week progress bar.
- "Previous plans" collapsed at the bottom.
- "Exercises" entry (search the library), opening the existing library screen with category tabs and a grid of cards (not one long list of identical buttons).

**Book** (New, replaces Discover)
- See 5.2: next booking, floor slots with crowd meter, classes, personal training.

**Workout** (Keep, small changes)
- One Start button; 3D overview reachable inside. Keep set-by-set logging.
- Workout complete: keep celebration, add Share card, PR highlights, "Next workout: Push, Fri".

**Progress** (Change)
- Top: a summary strip (3 stats with trends: weight change, workouts completed %, visits per week) and the active goal.
- Tabs or segmented control: **Body** (weight and measurements, photos) · **Training** (completion, PRs top 5, volume) · **Reviews** (existing).
- Each chart's explanation moves into ⓘ. "View as table" becomes a small table icon button.
- Personal records: top 5 with "See all 62".

**Me** (Change)
- Sections: Membership (status, plan, renew, pause or cancel, invoices), Referral code, Preferences (notifications, dark mode), Privacy (consents, data requests, existing), Sign out.
- Membership screen: remove demo controls (presenter mode only). Invoice list shows the last 3 with "See all".

**Pass** (Keep) plus check-out button when inside.

### 6.2 Trainer (phone first)

**Today** (Change)
- Top: **"Start here"**, the 3 most important items across all lists, ordered by: session in the next hour, critical at-risk client, overdue review, awaiting plan.
- Stats row (sessions, need attention, reviews due, awaiting plan) stays, with trends where meaningful.
- Lists collapse to 3 rows each with "Show all"; each row has an **inline action**: Nudge (WhatsApp or in-app), Review, Assign plan, Open.
- New section: **Client wins this week** (5.5).
- Today's **classes** with roster link.

**Clients** (Change)
- Rows with photo, at-risk level chip, last visit, plan status. Filters: at risk, no plan, review due.
- Client profile: header with photo, goal and progress, at-risk reasons; tabs: Overview, Plan, Logs, Progress, Notes.

**Assign a plan in 2 taps** (Change)
- From a client: "Assign plan" → pick template (search, recent first) → Publish. Advanced editing stays in Builder.
- **Copy last week** and **Assign to several clients** (bulk publish the same template to selected clients, each gets their own version).

**Schedule** (Keep plus)
- Add classes they teach; availability and leave (exists) reachable from here.

**My month** (New, in Me or Today)
- PT sessions delivered (trend), classes taught, clients retained (renewed / due), average review rating, members saved after nudges.

### 6.3 Front desk (laptop and tablet first, must work on phone)

**Check-in** (Change)
- Left: search and scan (keep). Result card shows a **large photo**, name, plan, status, visits left, dues, and the action (Check in / Check out / Collect dues / Renew).
- Right column (no more empty panel):
  1. **Inside now** (count plus list, check out per row).
  2. **Arriving soon**: floor and PT bookings and classes in the next 2 hours.
  3. **Today's tasks**: follow-ups due (leads, at-risk calls), dues to collect, renewals today, freeze requests, birthdays. Each with a WhatsApp or Done action.
- Scanning the same member again while inside → check-out prompt.

**Members** (Change)
- Photo, name, phone, plan, status, **last visit**, ends, trainer, at-risk chip.
- Row actions on hover or swipe: Check in, Collect, Renew, WhatsApp.
- Pagination or virtual scrolling plus a count; saved filters (Ending this week, Dues, At risk, Frozen).

**New member** (Change)
- Add photo step (camera on tablet or phone, upload on laptop).
- "From a lead" option prefilled.
- Ends with: send the app invite (QR to scan plus WhatsApp link) and a first booking.

**Leads** (New) per 5.4. **Freeze requests** queue (New). **Bookings** (Keep, add floor slots and classes).

### 6.4 Owner and branch manager (laptop first, readable on phone)

**Dashboard** (Change)
- Top row with trends vs previous period: Collected, Dues, Active members (net change), Renewal rate, At risk (count and ₹), Members saved this month.
- **Branch comparison** strip (all-branches view only): each branch with active members, collected, renewal rate, crowd now.
- "Needs attention" becomes **action cards**: "19 memberships end in 14 days → Remind all (WhatsApp tasks)", "7 overdue invoices, ₹40,002 → Send reminders", "1 refund waiting → Review".
- Keep the billed vs collected chart, the peak-hours heatmap, and trainer utilisation.
- Add **member growth** chart (joined vs left per week) and **lead funnel** mini-card.

**Retention** (New) per 5.1.
**Leads** (New) per 5.4.
**Classes** (New) setup per 5.3.
**Reports** (Change): add retention, exit reasons, leads funnel, class utilisation, floor occupancy by hour; every report has branch and date filters (exists) plus CSV export (exists).
**Branches** (Change): floor capacity per hour, booking policy, opening hours, crowd now.
**Policies** (Change): at-risk thresholds, nudge playbook on or off per step, freeze rules, auto check-out hours, no-show rules, referral reward, win-back discount limit.
**Communications** (Change): templates for email **and** WhatsApp, the nudge playbook view.
**Set up your gym** checklist (New, shown until done): logo, branches and capacity, plans, staff, import members, first class, first check-in, invite members.

### 6.5 Platform admin (low priority)
- Gym health score: active members, staff logins in 7 days, subscription status, usage vs plan limit (active members).

---

## 7. Demo data (seed) requirements

Make the demo look like a living gym. All dates **relative to today**.

- Pulse Fitness: 3 branches (keep), **~450 members total** (Andheri ~200, Bandra ~150, Powai ~100), 6 months of history.
- Behaviour mix: 45% regulars (3–5 visits a week), 25% casual (1–2), 15% slipping (visits dropping, become "watch" or "at risk"), 10% lapsed or expired, 5% frozen.
- Today: realistic check-ins so far for the current time of day, with ~15–40 people "inside now" per branch during peak hours; some auto check-outs.
- Floor bookings for today and the next 7 days, busier at 6–9 am and 6–9 pm.
- 8–12 recurring classes per branch, rosters and waitlists, some no-shows.
- ~60 leads across stages and sources, 30% conversion history.
- At-risk: ~25 members at various levels; ~8 "saved this month" stories (nudge sent → visited again or renewed).
- One active challenge ("12 visits in December") with ~120 participants.
- Keep the 4 persona members' stories (Arjun, Priya, Rahul, Sneha) and the staff personas unchanged; add:
  - **Karan** (member): at risk, last visit 16 days ago, membership ends in 9 days, so the retention flow can be demoed end to end.
  - **A lead** "Ritika" with a trial booked tomorrow at Bandra.
- Member avatars: generated illustrations or initials, never photos of real people.

### Demo guide scenarios to add

1. "Book a quiet slot at another branch as Arjun"
2. "Save an at-risk member as Neha" (retention screen → WhatsApp → member returns)
3. "Convert a trial lead as Pooja"
4. "Check a member in and out, and watch the crowd meter"
5. "Assign a plan in 2 taps as Coach Meera"
6. "First day as Sneha" (welcome → starter workout → first booking)
7. "Join a class waitlist as Priya and get the spot"

---

## 8. Build phases

Each phase: plan mode first, one commit per step, all tests green (unit, typecheck, check-docs, affected e2e), work on a branch named after the phase, push only that branch. Update `docs/PLAN.md` M7 checklist as steps finish.

### Phase 1: Polish pass and foundations (do first)
1. UX rules in `CLAUDE.md` (section 3).
2. Naming and member navigation (4.1), Book tab placeholder that moves PT booking there.
3. Presenter mode (4.4).
4. Shared `Stat` with trends (4.6), applied to owner dashboard and member Progress summary.
5. Copy pass: shorten text on every member and trainer screen per the copy budget; explanations into ⓘ.
6. Member Home hero logic (6.1) and compact rows; goal on Home.
7. Progress restructure (summary, tabs, top 5 PRs).
8. Exercise library as category grid with search.
9. Owner "Needs attention" as action cards.

**Done when:** member Home fits in ~1.5 phone screens, no member-facing internal terms remain, no demo controls visible with presenter mode off, Progress ≤ 2 screens before tabs.

### Phase 2: Notifications, WhatsApp, photos, richer seed
1. Notifications port and inbox (4.2).
2. WhatsApp helper and templates (4.3).
3. Member photos (4.5).
4. Seed expansion (section 7, without the modules not built yet).

### Phase 3: Retention engine
1. `retention.ts` score plus tests.
2. Lazy jobs: nudges, renewal reminders, tasks.
3. Desk "Today's tasks", trainer inline nudges.
4. Freeze instead of quit, exit reasons, freeze request queue.
5. Owner Retention screen and "Members saved".
6. Win-back.

### Phase 4: Booking, check-out, crowd meter
1. Branch floor capacity and booking policy.
2. Floor slot booking (member Book tab, desk Bookings), concurrency tests.
3. Check-out (desk, member, auto).
4. Crowd meter (member, desk, owner).
5. Calendar (.ics) for all bookings.

### Phase 5: Classes and waitlists
Per 5.3, including trainer roster, desk class check-in, reports.

### Phase 6: Leads, trials, referrals
Per 5.4, including funnel report and the website trial form.

### Phase 7: Engagement
Challenges, streak milestones, share card, first-day experience, client wins, trainer "My month".

### Phase 8: Multi-branch and setup
Branch comparison, member growth chart, set-up checklist, admin health score, final demo-guide scenarios, full e2e pass at 360, 768 and 1440 px, Lighthouse.

---

## 9. Architecture rules for this milestone

- **Repositories only.** New features read and write through `packages/shared` repository ports. New ports go into the Dexie **and** Postgres implementations and the shared contract suite in the same commit. The ratchet test must not grow.
- **Business rules are pure functions** in `packages/shared/src/domain/` with unit tests: retention score, slot capacity, auto check-out, challenge progress, lead stage transitions, crowd count.
- **Migrations:** new tables (notifications, floor_slots or floor_bookings, check-out columns on check_ins, challenges, challenge_entries, referrals, freeze_requests, exit_reasons, tasks) get Drizzle migrations with RLS (gym_id), same conventions as `docs/BACKEND.md`.
- **Jobs:** every time-based action is a service function (`runRetentionJobs(now)`, `autoCheckOut(now)`, `offerWaitlistSpots(now)`) called lazily in demo mode and by pg-boss on the server later.
- **Permissions:** every new screen and action goes through `permissions.ts` (deny by default). Members see only their own data; leaderboards show first name and initial only and only for opted-in members.
- **Bundle budget:** keep the member return visit under the existing budget; lazy-load charts, Builder, class and lead screens.
- **Accessibility:** existing rules (contrast, 44 px targets, labels) apply; celebrations respect reduced motion.

---

## 10. Out of scope for now

- Languages other than English.
- Paid WhatsApp Business API sending (links only).
- Real payments (Razorpay) and real OTP: backend milestone (M6B).
- Biometric or turnstile integration.
- Nutrition and habit tracking, retail POS, payroll, equipment and incidents (revisit after Phase 8).

---

## 11. How to use this file (for Claude Code)

- Work one phase at a time, in order, unless told otherwise.
- At the start of each phase: re-read sections 3, 9 and the phase's specs, then enter plan mode and propose steps with the files you will touch.
- Do not invent features outside this file; propose them in your summary instead.
- After each phase: update `docs/PLAN.md`, list what changed per role, and note anything in this file that turned out to be wrong so it can be updated.
