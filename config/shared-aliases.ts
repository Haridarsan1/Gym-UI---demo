import { fileURLToPath } from "node:url";

/**
 * Where the shared code lives. The web app and the server both import it by the same names (`@/domain/…`, `@/api/repo/ports`), so moving it to
 * `packages/shared` changed no importer. These entries must come before the `@` catch-all, which maps to the web app’s own `src/`.
 * The same map is in `tsconfig.json` (`paths`) and `server/tsconfig.json`; `src/api/repoBoundary.test.ts` checks the three agree.
 */
const shared = (p: string) => fileURLToPath(new URL(`../packages/shared/src/${p}`, import.meta.url));

export const sharedAliases = [
  { find: /^@\/domain\//, replacement: `${shared("domain")}/` },
  { find: /^@\/lib\/when$/, replacement: shared("lib/when.ts") },
  { find: /^@\/api\/repo\/ports$/, replacement: shared("repo/ports.ts") },
  { find: /^@\/api\/repo\/contract$/, replacement: shared("repo/contract.ts") },
  { find: /^@\/api\/repo\/registry$/, replacement: shared("repo/registry.ts") },
  { find: /^@\/api\/runtime$/, replacement: shared("services/runtime.ts") },
  { find: /^@\/api\/context$/, replacement: shared("services/context.ts") },
  { find: /^@\/api\/errors$/, replacement: shared("services/errors.ts") },
  { find: /^@\/api\/clock$/, replacement: shared("services/clock.ts") },
  { find: /^@\/api\/policies$/, replacement: shared("services/policies.ts") },
  { find: /^@\/api\/desk$/, replacement: shared("services/desk.ts") },
  { find: /^@\/api\/checkin$/, replacement: shared("services/checkin.ts") },
  { find: /^@\/api\/pass$/, replacement: shared("services/pass.ts") },
  { find: /^@\/api\/member$/, replacement: shared("services/member.ts") },
];
