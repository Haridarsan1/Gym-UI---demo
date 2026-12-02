# packages/shared

Code that runs in the browser (demo mode, Dexie) and on the server (Postgres) without change:

- `src/domain/` — types (zod), permissions and every business rule, as pure functions with unit tests.
- `src/repo/` — the repository ports (`ports.ts`) and the contract suite every implementation must pass (`contract.ts`).
- `src/lib/when.ts` — Indian date and time formatting the domain uses.

Import it by the old names (`@/domain/…`, `@/api/repo/ports`, `@/api/repo/contract`, `@/lib/when`): path aliases in `tsconfig.json`, `config/shared-aliases.ts` (Vite and Vitest) and `server/tsconfig.json` point here. It has no build step and no dependencies of its own (zod comes from the app that imports it). Rules: no Dexie, no React, no browser or Node APIs.
