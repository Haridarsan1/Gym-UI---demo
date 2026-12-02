# EMBER --- Master Product, UX & Implementation Specification

**Document type:** Authoritative product and UI/UX implementation brief\
**Product:** Ember Gym Management SaaS\
**Status:** Design direction approved for discovery-complete roles;
recommended direction for remaining roles\
**Audience:** Product/design and coding agents\
**Implementation principle:** Audit first, plan second, implement in
reviewed phases.

------------------------------------------------------------------------

## 1. Purpose and authority of this document

This document consolidates the Ember product and design decisions made
during discovery and defines recommended directions for the remaining
roles. It is intended to be placed in the project root so the
development agent can read it before planning or implementing changes.

Treat this document as the product-level source of truth for the
redesign. It does **not** authorize blind rewrites, changes to business
rules, database migrations, API contract changes, or removal of existing
functionality.

Where this document describes a desired experience but the current
application does not yet support the underlying capability, the agent
must: 1. inspect the current implementation and data model; 2. identify
the gap; 3. distinguish UI work from required backend/domain work; 4.
propose the smallest safe implementation; 5. report any decision that
requires product approval before changing behavior.

If the repository's actual behavior conflicts with an assumption in this
document, report the conflict. Do not silently invent behavior.

## 2. Product vision

Ember is a connected Gym Management SaaS platform with role-specific
workspaces for:

-   Member
-   Trainer
-   Front Desk
-   Finance
-   Branch Manager
-   Owner
-   Platform Admin

The product should combine a premium fitness experience with dependable
gym operations and financial control.

**Design concept:** Luxury Wellness\
**Primary inspiration:** Apple Fitness+\
**Transformation:** Complete redesign of the authenticated application,
not incremental surface styling.

Ember must feel like one coherent product, not seven unrelated
applications. Shared entities and workflows should connect the roles,
while each role receives its own information architecture, navigation,
priorities and permissions.

## 3. Non-negotiable constraints

### 3.1 Public landing page protection

The public landing page must remain completely untouched and visually
identical.

Do not modify: - landing page components or route behavior; - landing
page styles, tokens or shared styles that affect it; - content, imagery,
animation or responsive behavior; - public navigation, SEO metadata or
marketing interactions.

Before work begins, identify the exact landing-page files and establish
a baseline. Keep redesign styles scoped to the authenticated
application. If a shared token or component could affect the landing
page, do not change it without an isolated, verified approach.

### 3.2 Preserve working product behavior

Unless a separately approved change is necessary: - preserve
authentication and session behavior; - preserve routes and route
guards; - preserve role permissions and data access boundaries; -
preserve API contracts and backend integrations; - preserve existing
persistence and demo workflows; - preserve current business rules and
validation; - preserve historical records and auditability; - do not
replace real data with invented metrics; - do not add buttons or
controls that appear functional but do nothing.

### 3.3 No premature implementation

The first agent task is repository audit and implementation planning,
not coding. The agent must inspect the actual codebase before proposing
file-level changes.

## 4. Visual design system

### 4.1 Approved visual direction

Blend **Warm Luxury** with **Contemporary Wellness**.

Foundation: - warm ivory and cream; - stone and warm neutral surfaces; -
charcoal and deep ink; - Ember orange as the recognizable brand/action
accent; - muted sage, lavender and champagne as supporting accents.

Conceptual palette references (not final production tokens): - warm
ivory: `#F2EDE4` - stone: `#D9CDBB` - charcoal: `#242321` - deep ink:
`#141414` - Ember orange: `#E87536` - sage: `#A5AA8A` - lavender:
`#B7A2C9` - champagne: `#C9AC79`

The agent must validate and refine accessible semantic tokens rather
than copy these values blindly. Establish contrast-compliant states for
text, surfaces, borders, focus, disabled controls, success, warning,
danger and information.

### 4.2 Themes

Both light and dark themes are first-class experiences. Do not implement
dark mode as a simple colour inversion. Review every major route in both
themes.

### 4.3 Visual principles

-   Premium, modern, calm, confident and spacious.
-   Strong typographic hierarchy and editorial composition.
-   Meaningful use of photography for workouts, featured programs and
    motivational moments.
-   Use charts, timelines, progress visuals and custom graphics for
    data.
-   Restrained motion and purposeful micro-interactions.
-   Responsive layouts designed intentionally for mobile and desktop.
-   Avoid excessive gradients, glassmorphism, neon, clay/puffy UI,
    repetitive KPI cards, dense text walls and generic admin templates.
-   Do not use photography as decoration where it reduces clarity or
    task speed.
-   Operational roles should prioritize speed and information density;
    Member experiences can be more immersive.

### 4.4 Role-specific navigation

Different roles must have different navigation structures based on their
tasks. Reuse visual language and shared primitives, not identical
shells.

### 4.5 Device strategy

Member and Trainer are mobile-first experiences adapted to desktop.
Desktop may expand into a richer workspace; it must not simply stretch a
mobile screen.

Front Desk, Finance, Branch Manager, Owner and Platform Admin may use
desktop-optimized workspaces, but all critical workflows must remain
responsive and usable on supported smaller screens.

## 5. Shared product/domain principles

The same underlying Member, membership, booking, attendance, workout,
payment and organization records must be shared across role workspaces.
Role-specific UI must not create duplicate or conflicting business
records.

### 5.1 Core shared systems

-   Identity, authentication and role/permission model
-   Organizations, branches and tenant context
-   Member profiles and onboarding
-   Membership plans, entitlements and access status
-   Attendance and check-in/check-out
-   Trainer availability and appointments
-   Group classes and reservations
-   Workouts, exercises, programs and assignments
-   Live coaching sessions
-   Assessments and progress history
-   Messaging, contextual comments and notifications
-   Invoices, payments, allocations, refunds and reconciliation
-   Staff, shifts and operational tasks
-   Reporting, audit events and exports
-   SaaS subscriptions and platform administration

The list is a target domain map, not an instruction to create all these
modules from scratch. Audit what already exists.

### 5.2 Important entity distinctions

Do not conflate: - Member profile, membership, payment and login
account; - invoice and payment; - payment transaction and payment
allocation; - class reservation, personal training appointment and
self-guided workout; - prescribed workout target and performed workout
result; - Trainer-private notes and Member-visible feedback; -
attendance check-in and check-out events; - branch-level staff
permissions and platform-level permissions.

### 5.3 Auditability and history

Changes to memberships, billing, bookings, programs, assessments and
attendance must preserve appropriate history. Do not overwrite
historical records when a future plan or status changes. Sensitive
actions require role checks and traceable audit events where the domain
supports them.

## 6. Role 1 --- Member

**Discovery status:** Direction approved.

### 6.1 Product experience

A mobile-first fitness application adapted to desktop. The Member home
is a balanced fitness home, not a generic account dashboard.

### 6.2 Home hierarchy

1.  Today's workout --- primary focus.
2.  Fitness progress --- secondary focus.
3.  Upcoming sessions and bookings.
4.  Membership and account information.
5.  Goals, milestones and coaching updates.

### 6.3 Navigation direction

Immersive app-style navigation with a floating dock. Five proposed
destinations: - Home - Train - Discover - Progress - Profile

Before implementation, map these destinations to actual existing routes
and capabilities. Do not invent a Discover feature if the product does
not support it; propose the closest existing feature or report the gap.

### 6.4 Workout experience

Hybrid guided workout and performance tracker: - workout
photography/video where available; - 3D exercise demonstrations where
already supported; - sets, reps, weights and rest timers; - live
performance tracking; - personal records and feedback; - pause, resume,
skip and revisit; - interruption recovery; - permitted exercise
substitutions.

Flow is guided but flexible. Members can navigate exercises within the
rules of the assigned workout.

### 6.5 Progress and goals

Combine a visual fitness journey with detailed performance analytics: -
activity and consistency; - weekly/monthly progress; - strength and
training volume; - personal records; - measurements and milestones; -
achievements and history.

Members can set goals such as muscle building, weight loss, strength,
endurance or general fitness. Trainers may recommend or adjust goals
collaboratively. Preserve goal history.

### 6.6 Coaching collaboration

Members and Trainers share relevant goals, programs, assigned workouts,
feedback, progress reviews, appointments and communication.
Trainer-private notes must not be exposed as Member-visible feedback.

### 6.7 Communication

Integrated coaching communication, not a general social network: -
direct Trainer--Member conversations; - workout feedback; - progress
comments; - program updates; - assessment discussions; -
appointment/session reminders; - contextual conversation history.

## 7. Role 2 --- Trainer

**Discovery status:** Direction approved.

### 7.1 Product experience

Mobile-first coaching app adapted to desktop. Desktop expands into a
more capable planning and client-management workspace.

### 7.2 Trainer home

Hybrid coaching workspace combining: - today's sessions and daily
operations; - attention items; - client management; - trainer
performance and workload.

### 7.3 Client management

Hybrid visual client cards and compact directory: - assigned/unassigned
status; - goal and coaching status; - last activity and next session; -
searchable, filterable, sortable directory; - quick actions.

### 7.4 Client profile

Coaching workspace with overview and detailed sections: - Overview -
Goals - Workout Plans - Progress - Sessions - Assessments - Coaching &
Notes

The overview should quickly answer: How is this Member doing? What needs
attention? What should I do next?

### 7.5 Workout builder and program planner

Three modes: 1. Individual quick workout. 2. Multi-week training
program. 3. Reusable workout/program templates.

Workout definitions should support exercises, sets, reps, target
weights, rest, instructions and demonstrations where available.

Trainer-created workouts must feed the Member's guided workout
experience. Preserve the distinction between prescribed targets and
performed results. Record skipped, substituted, incomplete and completed
exercises where supported.

Editing future plans must not rewrite completed historical workout
records. Use versioning or equivalent history-preserving behavior
appropriate to the existing architecture.

### 7.6 Adaptive structured programs

Trainers define: - program duration (for example, 4/8/12 weeks); -
frequency and split; - training and recovery days; - progression
targets; - milestones.

Members may move ordinary workouts within Trainer-defined constraints.
Protect recovery intervals and program integrity. Schedule changes
synchronize across Member and Trainer views.

Moving a self-guided workout must not automatically reschedule a booked
personal training appointment.

### 7.7 Calendar and appointments

Hybrid visual calendar and coaching agenda: - day/week/month planning; -
availability and recurring sessions; - conflict detection; - daily
session agenda; - contextual appointment details; - Member preparation
context and relevant coaching history.

Member bookings, Trainer availability and Front Desk visibility must
stay synchronized.

### 7.8 Live coaching

Complete live coaching experience: - pre-session Member context; -
exercise management; - sets, reps, weights and rest periods; -
observations and performance tracking; - exercise/target adjustments; -
post-session summary; - appropriate Member-visible progress and
feedback.

Keep private Trainer notes separate from Member-visible summaries. Live
coaching records must remain distinguishable from self-guided workouts
while contributing appropriately to Member progress.

### 7.9 Assessments

Complete fitness assessment ecosystem: - reusable assessment
templates; - weight and body measurements; - body composition where
supported; - strength, endurance and mobility benchmarks; - baseline and
recurring reviews; - progress comparisons and charts; - progress
photographs with explicit Member consent; - collaborative review
sessions; - goal and program recommendations.

Preserve assessment history. Do not make medical diagnoses.

### 7.10 Communication

Unified coaching communication hub: - one-to-one messaging; -
conversations attached to workouts, assessments and appointments; -
progress comments and program updates; - notifications, unread state and
priority items; - accessible communication history.

### 7.11 Trainer analytics

Complete Trainer performance intelligence: - operational workload and
sessions; - attendance and cancellations; - active client portfolio; -
schedule utilization; - Member goal progress and consistency; -
assessment trends; - engagement and retention indicators where valid; -
overdue reviews and Members needing attention.

Analytics must be actionable and data-grounded. Do not claim causal
coaching effectiveness from correlation alone. Missing data must not be
shown as zero.

## 8. Role 3 --- Front Desk

**Discovery status:** Direction approved.

### 8.1 Product experience

An operational command center optimized for speed, accuracy and busy
reception workflows.

### 8.2 Home

Hybrid Front Desk command center: - fast Member search; - QR scanning
where supported; - quick check-in; - today's check-ins; - upcoming
bookings; - recent registrations; - membership/payment alerts; - quick
operational actions.

Support keyboard-efficient workflows and touch-friendly controls.

### 8.3 Check-in

Hybrid check-in: - staff-assisted lookup; - Member digital pass/QR
scan; - self-service kiosk where hardware/integration exists.

All methods must use the same attendance system. Enforce duplicate
protection, membership validity and branch access. Failed/restricted
check-ins must explain the reason and offer staff resolution.

### 8.4 Registration and onboarding

Adaptive registration: - quick registration for busy periods; - guided
onboarding for complete details; - Member can complete missing profile
details later through their app.

Keep these states separate: - Member profile; - membership; - payment; -
login account; - onboarding completion.

Creating a Member profile must not automatically activate a paid
membership or login.

### 8.5 Membership operations

Permission-based membership workspace: - view plans and benefits; -
sell/assign authorized plans; - initiate renewals, upgrades and
freezes; - submit cancellation/exception requests; - view relevant
payment status.

Refunds, financial adjustments and sensitive approvals remain
permission-controlled. Members can view their plan, benefits, expiry and
request permitted changes.

### 8.6 Bookings

Unified booking ecosystem: - Member self-service booking; - Front
Desk-assisted booking; - Trainer availability and appointment
management; - capacity, conflict, cancellation and waitlist rules; -
synchronized attendance and booking status; - relevant Finance charge
visibility.

Class reservations, personal training appointments and self-guided
workouts remain separate entities.

### 8.7 Payment collection

Unified payment collection workspace: - membership fees; - booking
charges; - outstanding dues; - authorized partial payments; - receipts
and transaction references; - payment status and allocation visibility.

Finance retains control over refunds, adjustments, verification and
reconciliation. Failed/pending transactions must never be represented as
paid. Prevent duplicate submissions.

### 8.8 Member operations

Role-aware Member operations workspace: - searchable directory; -
operational profile; - contact details; - membership/access status; -
attendance; - bookings; - payment status and dues; - onboarding/account
status; - activity timeline; - contextual quick actions.

Fitness/coaching details remain primarily in Member and Trainer
workspaces. Apply least-privilege access.

## 9. Role 4 --- Finance

**Discovery status:** Finance home approved; remaining design direction
recommended by this specification.

### 9.1 Product experience

A premium financial intelligence and control workspace. It must balance
financial overview with a task-oriented work queue. It should not be a
generic KPI dashboard.

### 9.2 Finance home --- approved direction

Hybrid Financial Intelligence Workspace: - financial position; -
invoiced and collected amounts shown distinctly; - outstanding
receivables; - refunds and adjustments; - membership and booking revenue
breakdown; - payment-method distribution where supported; - financial
trends; - operations queue for failed/pending payments, overdue
invoices, refunds and unreconciled transactions.

Every metric should drill down to its source records. No fabricated
values.

### 9.3 Billing and invoices --- recommended direction: Unified Billing and Receivables Engine

Capabilities: - membership invoices; - booking charges; - additional
services and approved fees; - configurable taxes and discounts; -
recurring membership billing where supported; - partial payments; -
overdue invoices; - credit notes and adjustments; - payment
allocation; - automated reminders; - invoice history and audit trail.

Invoice and payment are distinct records. One invoice may have multiple
payments. Payment allocations must be explicit and traceable. Do not
assume a payment gateway or tax jurisdiction; inspect existing
configuration and integrations.

### 9.4 Transactions and payment verification

Recommended workspace: - searchable transaction ledger; - status
filters; - payment method and source references; -
pending/failed/successful/refunded states; - duplicate detection; -
manual verification only where supported by the current payment model; -
drill-through to invoice, Member, booking or membership; - traceable
status changes.

Do not mark an external payment successful without a verified gateway
response or authorized verification workflow.

### 9.5 Reconciliation

Recommended reconciliation workspace: - payment gateway/bank/cash
records as supported by integrations; - expected vs received
comparisons; - unmatched transactions; - duplicate or partial settlement
exceptions; - reconciliation batches and status; - reviewer/approver
history; - exportable audit detail.

If no real bank or gateway integration exists, clearly label
manual/imported reconciliation and do not simulate live bank
connectivity.

### 9.6 Refunds, adjustments and disputes

Recommended controlled workflow: - refund request and reason; - source
transaction and invoice reference; - policy and permission checks; -
approval thresholds configurable by organization; - partial/full
refund; - refund processing status; - failed refund handling; - credit
note/ledger impact; - immutable original transaction history; - dispute
evidence and notes where supported.

Front Desk may initiate requests only where permitted. Finance controls
approval and execution according to policy.

### 9.7 Daily close and cash management

Recommended daily close workspace: - opening/closing cash balance where
cash is tracked; - cash collections; - card/online collections; -
refunds and adjustments; - expected vs actual totals; - discrepancies
and explanations; - close checklist; - preparer/reviewer and
timestamps; - reopen process requiring authorization and audit.

Do not invent cash handling if the current product does not track it.

### 9.8 Financial reports and analytics

Recommended reports: - revenue by branch and period; - collections by
payment method; - membership revenue and renewals; - booking/class
revenue; - outstanding receivables and aging; - refunds and
adjustments; - discounts; - payment failure trends; - daily close
summaries.

Define report formulas and source records. Distinguish cash basis,
invoice basis and other accounting definitions as appropriate. Do not
label a metric "profit" unless costs/expenses and the correct
calculation are present.

### 9.9 Finance permissions

Finance role permissions should be granular: - view; - create; -
collect/record; - verify; - approve; - refund; - adjust; - reconcile; -
close; - export.

Sensitive operations should use server-side authorization and audit
events, not just hidden UI controls.

## 10. Role 5 --- Branch Manager

**Discovery status:** Recommended direction; no user-specific option
selection required.

### 10.1 Product experience

A branch operations command center for running one or more assigned
branches. It should bridge day-to-day operations and branch performance
without duplicating the Owner's company-wide strategic view.

### 10.2 Home --- recommended direction: Branch Operations Intelligence

Prioritize: 1. Today's branch health and operational alerts. 2. Live
attendance/check-in and capacity context where available. 3. Staff
coverage, shifts and exceptions. 4. Bookings, class capacity and Trainer
availability. 5. Membership activity, new registrations and renewals. 6.
Collection/dues overview with restricted financial detail. 7. Tasks and
issues requiring manager action.

The manager should immediately understand: Is the branch operating
normally? What needs intervention? Who is responsible? What should
happen next?

### 10.3 Navigation recommendation

-   Overview
-   Operations
-   Members
-   Staff & Shifts
-   Trainers & Classes
-   Bookings
-   Memberships
-   Branch Reports
-   Tasks & Approvals
-   Settings (permission-limited)

Adapt labels and routes to existing capabilities.

### 10.4 Core capabilities

**Branch operations** - daily operational status; - attendance trends; -
capacity/occupancy if supported; - check-in exceptions; - operational
incidents and follow-up.

**Staff and shifts** - staff roster; - shift coverage; -
leave/availability; - schedule conflicts; - workload visibility; - task
assignment and follow-up.

**Trainer and class operations** - Trainer availability; - class
schedules and capacity; - unassigned sessions; - booking conflicts; -
class attendance and utilization.

**Member and membership operations** - onboarding completion; -
membership expiry/renewal overview; - retention and engagement signals
where valid; - service issues and escalations.

**Approvals** - discounts, freezes, cancellations, refunds or
adjustments only if delegated by policy; - approval queue with reason,
source, history and audit.

**Branch reporting** - registrations; - active memberships; -
attendance; - bookings and utilization; - collections and receivables
summary; - staff coverage; - operational exceptions.

### 10.5 Finance boundary

Branch Managers may see branch-level financial summaries if authorized,
but must not automatically receive unrestricted transaction, bank,
payroll or refund access. Separate operational visibility from financial
authority.

### 10.6 Multi-branch managers

If a manager is assigned multiple branches, provide an explicit branch
selector and consolidated view limited to their assigned scope. Never
infer access from a client-side branch selector.

## 11. Role 6 --- Owner

**Discovery status:** Recommended direction.

### 11.1 Product experience

An executive business intelligence workspace for owners/operators. It
should emphasize strategic clarity, business health, comparisons, trends
and decisions---not daily reception tasks.

### 11.2 Home --- recommended direction: Executive Business Intelligence

Prioritize: 1. Business overview across authorized branches. 2. Revenue
and collection trends with clear definitions. 3. Membership growth,
retention and churn indicators. 4. Branch comparison and performance
variance. 5. Member engagement and attendance trends. 6. Staff/Trainer
capacity and utilization. 7. Operational risks and approval items. 8.
Strategic opportunities and recommended areas to investigate.

The Owner should be able to answer: - Is the business growing
sustainably? - Which branches need attention? - Are Members joining,
engaging and renewing? - Where are operational bottlenecks? - What
decisions require my approval?

### 11.3 Navigation recommendation

-   Executive Overview
-   Branches
-   Business Performance
-   Revenue & Finance (permission-limited)
-   Membership & Retention
-   People & Workforce
-   Operations
-   Approvals
-   Reports & Exports
-   Organization Settings

### 11.4 Core capabilities

**Company-wide overview** - branch comparisons; - period-over-period
trends; - membership growth; - retention and churn; -
revenue/collections; - occupancy and utilization where measured.

**Branch intelligence** - drill down from company to branch; - compare
equivalent periods; - identify outliers and trends; - view branch
manager follow-up and operational status.

**Business performance** - revenue and collections separated; -
recurring vs one-time revenue where source data supports it; -
receivables and refunds; - membership plan mix; - renewal performance; -
cost and profitability only if actual expense/cost data exists.

**People and workforce** - staff capacity; - Trainer utilization; -
staffing gaps; - performance indicators with fair, transparent
definitions.

**Approvals and governance** - high-value discounts/refunds; - branch
exceptions; - delegated approvals; - role/permission administration only
within authorized organization scope; - audit history.

### 11.5 Owner vs Platform Admin boundary

Owner manages their gym organization and authorized branches. Platform
Admin manages the SaaS platform and tenant-level operations. Do not
combine these responsibilities.

## 12. Role 7 --- Platform Admin

**Discovery status:** Recommended direction.

### 12.1 Product experience

A separate SaaS control plane for platform operations. It should feel
like a secure, high-clarity administration and support environment, not
another gym dashboard.

### 12.2 Home --- recommended direction: SaaS Platform Control Center

Prioritize: 1. Platform health and service status where telemetry
exists. 2. Tenant/organization lifecycle. 3. Subscription and plan
operations. 4. Onboarding and activation pipeline. 5. Support and
escalation queue. 6. Security, audit and suspicious activity indicators
where available. 7. Integration/configuration exceptions. 8.
Platform-wide usage and adoption analytics.

Do not fabricate infrastructure health or security alerts if no
telemetry source exists.

### 12.3 Navigation recommendation

-   Platform Overview
-   Organizations / Tenants
-   Subscriptions & Plans
-   Onboarding
-   Users & Access
-   Support & Cases
-   Integrations
-   Platform Configuration
-   Audit & Security
-   Usage & Analytics

### 12.4 Core capabilities

**Tenant management** - organization listing and search; - tenant status
and lifecycle; - organization setup; - branch/tenant metadata; -
suspension/reactivation through audited workflows; - tenant isolation
verification.

**Subscription administration** - SaaS plans and entitlements; -
subscription status; - billing period and renewal state; - trials and
plan changes; - payment status where integrated; - account limits and
feature entitlements.

**User and access support** - user lookup within authorized support
scope; - account state and authentication troubleshooting; - role
assignment only through approved authorization; - secure support
workflows; - no casual impersonation or password exposure.

**Support operations** - cases and escalations; - tenant context; -
severity and ownership; - action history; - resolution notes.

**Platform configuration** - feature flags; - supported integrations; -
global settings; - tenant-level overrides with clear scope and audit.

**Audit and security** - privileged actions; - role/permission
changes; - tenant lifecycle actions; - access events where available; -
export and retention controls.

### 12.5 Security boundary

Platform Admin access must be explicit, least-privilege and auditable.
Platform Admin must not casually inspect private Member fitness data or
financial details. Support access to tenant data should be
purpose-bound, logged and constrained by existing legal/security
requirements.

## 13. Cross-role workflow contracts

The agent must map each workflow to actual routes, services, tables and
permissions before changing code.

### 13.1 Registration to Member journey

Front Desk creates the Member profile → onboarding progresses →
membership is assigned and paid/activated according to business rules →
login is invited/activated → Member completes goals/preferences →
Trainer assignment occurs where applicable.

Do not collapse all states into one "active" flag.

### 13.2 Check-in to attendance

Member pass or Front Desk lookup → access validation → attendance event
→ duplicate protection → Member history update → Trainer visibility
where authorized → branch operations metrics.

### 13.3 Workout assignment and completion

Trainer creates/version-controls workout or program → Member receives
assignment → Member performs workout → actual performance is recorded
separately from prescribed targets → completion and feedback sync to
Trainer → progress analytics update.

### 13.4 Personal training appointment

Member views available slots → booking validates Trainer availability
and policy → appointment appears in Trainer calendar and Front Desk view
→ reminder → session attendance and live coaching → summary and relevant
progress update.

### 13.5 Class reservation

Member reserves a class → capacity and policy validation → waitlist if
full and supported → Front Desk and Trainer views update → attendance
recorded → applicable charge/payment tracked separately.

### 13.6 Membership and billing

Authorized plan selection → invoice created → payment recorded/verified
→ payment allocated → membership activation or renewal according to
policy → Member receipt/status → Finance ledger/reconciliation.

### 13.7 Assessment and progress review

Trainer records assessment → Member consent rules applied → historical
result preserved → Member sees permitted results → Trainer reviews and
discusses → goals/program may be adjusted without overwriting history.

### 13.8 Refund and adjustment

Request created → permission/policy validation → approval where required
→ transaction/refund processed → invoice/ledger adjusted → Member and
Front Desk status updated → audit history preserved.

## 14. Technical context and repository audit

The known project context indicates a stack including: - React -
TypeScript - Tailwind CSS - Vite - Framer Motion - TanStack Router -
Vitest - Playwright - Dexie/IndexedDB for browser-side demo persistence

The agent must verify the current repository and versions before relying
on this list. Do not upgrade or replace the stack simply for preference.

### 14.1 Required audit before implementation

Inspect and report: - project structure and scripts; - route tree and
role route guards; - authentication and session flow; - role/permission
definitions; - all existing screens per role; - shared components and
styling conventions; - design token/theme implementation; - data model,
persistence and API/service layer; - demo data and seed behavior; -
current test coverage; - existing landing-page files and dependencies; -
incomplete or placeholder features; - accessibility and responsive
issues.

### 14.2 Required audit deliverables

Create a report containing: 1. Current architecture summary. 2.
Role-to-route inventory. 3. Feature and workflow inventory. 4. Shared
component inventory. 5. Data/API dependencies. 6. Existing test
baseline. 7. Landing-page protection boundary. 8. Gaps against this
specification. 9. Risks and dependencies. 10. Proposed phased file-level
implementation plan.

Do not modify source files during this audit unless explicitly asked.

## 15. Recommended implementation sequence

The sequence is intentionally incremental.

### Phase 0 --- Audit and baseline

Repository inspection, screenshots, routes, behavior, test baseline,
landing-page boundary and gap report.

### Phase 1 --- Design system and authenticated shells

Tokens, typography, themes, primitives, navigation patterns, responsive
behavior, role shells. Keep styles scoped away from the public landing
page.

### Phase 2 --- Member

Use the Member experience as the visual and interaction benchmark.
Complete all approved Member workflows and verify both themes and device
sizes.

### Phase 3 --- Trainer

Build on shared workout, schedule, assessment and communication systems.
Validate Trainer--Member workflows.

### Phase 4 --- Front Desk

Implement operational command center, check-in, registration,
membership, bookings, Member operations and payment collection.

### Phase 5 --- Finance

Implement billing, invoices, transactions, verification, refunds,
reconciliation, daily close and reporting according to actual supported
backend capabilities.

### Phase 6 --- Branch Manager

Branch operational intelligence, staff coverage, approvals and branch
reporting.

### Phase 7 --- Owner

Executive business intelligence, branch comparisons, strategic reports
and approvals.

### Phase 8 --- Platform Admin

Tenant control plane, subscriptions, support, configuration, audit and
platform analytics.

### Phase 9 --- Integration and hardening

Cross-role E2E workflows, permissions, responsive QA, accessibility,
performance, security and regression testing.

The agent may recommend a different dependency order after repository
audit, but must explain why and preserve the role acceptance gates.

## 16. Visual and functional acceptance criteria

A role is not complete just because TypeScript compiles or a production
build succeeds.

For every role, capture and review: - desktop light; - desktop dark; -
mobile light; - mobile dark; - every major route; - key
empty/loading/error/success states; - primary interactions; -
permission-restricted states.

### 16.1 Responsive QA

At minimum test representative widths around: - 1440px - 1280px -
768px - 390px - 360px

Adapt to the project's supported breakpoints. Check overflow, touch
targets, sticky navigation, dialogs, tables, charts and keyboard
behavior.

### 16.2 Functional QA

-   all visible controls perform real actions;
-   forms validate and preserve data correctly;
-   navigation and back behavior work;
-   role guards are enforced;
-   loading, empty and error states exist;
-   actions update the correct underlying records;
-   refresh/reload persistence works where expected;
-   no duplicate payments, bookings or attendance events;
-   audit history is preserved.

### 16.3 Quality gates

For each phase: - typecheck; - lint if configured; - production build; -
relevant unit/component tests; - relevant Playwright E2E tests; -
cross-role regression tests; - screenshot review; - no unexplained
console errors.

### 16.4 Definition of done

A phase is accepted only when: 1. visual direction matches the approved
design; 2. core workflows work end to end; 3. data and permissions
remain correct; 4. desktop/mobile and light/dark are reviewed; 5. tests
and build pass; 6. no landing-page regression exists; 7. agent reports
changed files, behavior changes, tests and known limitations; 8.
user/product review is complete.

## 17. Required agent working protocol

The coding agent must work in this order:

**Step 1 --- Read this document completely.**

**Step 2 --- Audit only.** Do not start implementation.

**Step 3 --- Return a concise but complete audit report**, including: -
what exists; - what is missing; - conflicts with this specification; -
routes and files affected; - data/API dependencies; - risks; - proposed
phase plan.

**Step 4 --- Wait for approval** before the first implementation phase.

**Step 5 --- Implement one approved phase at a time.** - avoid broad
unrelated refactors; - keep changes scoped; - preserve existing
behavior; - run tests after meaningful changes; - capture screenshots; -
report exact changed files and verification results.

**Step 6 --- Stop at the phase gate** and provide the work for review.
Do not automatically continue to the next role.

### Agent must not

-   redesign the public landing page;
-   replace the app with a new mockup or static prototype;
-   remove existing routes or features without approval;
-   invent backend capabilities or live integrations;
-   fabricate metrics or seed data that appears real;
-   change database schemas or production data without an approved
    migration plan;
-   weaken authorization for UI convenience;
-   overwrite historical records;
-   mark tests passed without actually running them;
-   claim screenshots were captured if they were not;
-   implement every role in one giant change.

## 18. First task to give the coding agent

The first task is to read this specification and audit the repository.
The agent must not implement the redesign yet.

Expected response: 1. confirmation that the specification was read; 2.
role-by-role route inventory; 3. current design and component
architecture; 4. existing feature and workflow inventory; 5.
backend/data/API mapping; 6. test and screenshot baseline; 7.
landing-page isolation strategy; 8. gaps, conflicts and risks; 9.
recommended phased implementation plan; 10. explicit list of decisions
requiring user approval.

Only after reviewing that report should implementation begin.

------------------------------------------------------------------------

## Final product principle

**Ember should feel like one premium fitness and gym operations
ecosystem, with a distinct, purpose-built experience for every role.**

Visual quality is essential, but it must never come at the cost of
working features, trustworthy data, secure permissions or coherent
cross-role workflows.
