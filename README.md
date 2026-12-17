# Ember

Ember is a gym operations, personal training, and member experience web application. It pairs a public marketing site with five authenticated workspaces serving seven roles, backed by an in-browser Dexie (IndexedDB) demo store and an optional Node + Drizzle API server in `server/`.

## Quick start

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. Visit `/login` to sign in with the one-click demo account picker, or `/demo` for the interactive demo guide.

## Roles and routes

The public pages live at `/`, `/login`, `/signup`, and `/demo`. Authenticated users are routed to one of five code-split app areas based on their role:

| Role | Area path | Highlights |
| --- | --- | --- |
| Member (`member`) | `/m` | Today overview, workouts & guided session player, exercise library, progress, trainer reviews, 1:1 PT bookings, profile, membership, invoices, digital pass |
| Trainer (`trainer`) | `/t` | Coaching dashboard, assigned client directory & profiles, program & workout builder, exercise library, schedule, live coaching, assessments & reviews, workout log, profile & preferences (`/t/me`) |
| Front desk (`front_desk`) | `/desk` | QR & manual check-in, new member registration, member directory, membership operations, payment collection, bookings, overdue dues, receipts, day close |
| Finance (`finance`) | `/desk` | Shares `/desk` with permissions-scoped access; lands on `/desk/invoices` for invoices, payment verification, refunds & adjustments, reconciliation, day close, and exports |
| Owner (`owner`) | `/owner` | Executive dashboard, branch comparisons, reports, member directory & bulk actions (`/owner/members`), plans & policies, staff & branch management, communications, CSV import, audit log, settings |
| Branch manager (`branch_manager`) | `/owner` | Shares `/owner` scoped to assigned branches |
| Platform admin (`platform_admin`) | `/admin` | Tenant & organisation lifecycle, SaaS plans, support workspace, platform usage, configuration, audit trails |

## Demo guide

- **`/demo`** renders the guided demo overview.
- **`/login`** includes a **"Try the demo as"** picker covering all seven roles with seeded members, trainers, plans, invoices, bookings, and workouts stored locally in IndexedDB via Dexie.
- **`server/`** contains the optional backend workspace (`package.json`, `drizzle/`, `docker-compose.yml`) described in [docs/BACKEND.md](docs/BACKEND.md).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Run `tsc -b` and build the production bundle (`dist/`) |
| `npm run typecheck` | Type-check all TypeScript projects without emitting |
| `npm test` | Run the Vitest unit test suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run e2e` | Run the Playwright end-to-end suite |
| `npm run e2e:pwa` | Run Playwright PWA tests (`playwright.pwa.config.ts`) |
| `npm run e2e:webkit` | Run WebKit phone & desktop checks (`e2e/webkit.spec.ts`) |
| `npm run acceptance` | Run acceptance unit tests and Playwright acceptance specs |
| `npm run bundle-report` | Check production bundle budgets |
| `npm run lighthouse` | Run Lighthouse checks (`scripts/lighthouse.mjs`) |
| `npm run check-docs` | Verify documentation links and consistency |

## Documentation map

| Document | Role |
| --- | --- |
| [CLAUDE.md](CLAUDE.md) | Working rules, UX/responsive conventions, and verification gates |
| [docs/PRODUCT_PLAN.md](docs/PRODUCT_PLAN.md) | Source of truth for product direction and UX |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | Functional requirements (R01–R05) and role permissions |
| [docs/PLAN.md](docs/PLAN.md) | Architecture, folder layout, milestone checklists, and confirmed decisions |
| [docs/BACKEND.md](docs/BACKEND.md) | API server architecture and database setup (`server/`) |
| [docs/EMBER_MASTER_PRODUCT_UX_IMPLEMENTATION_SPEC.md](docs/EMBER_MASTER_PRODUCT_UX_IMPLEMENTATION_SPEC.md) | Reference design spec (light/dark tokens; `PRODUCT_PLAN.md` wins on conflicts) |
| `docs/milestones/` | Milestone plans and completion notes |
