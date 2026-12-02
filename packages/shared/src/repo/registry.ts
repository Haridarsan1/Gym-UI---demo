import type { Repos } from "@/api/repo/ports";

let fallback: Repos | null = null;
let current: Repos | null = null;

const active = (): Repos => {
  const r = current ?? fallback;
  if (!r) throw new Error("No repositories are configured. The app or the server must call setDefaultRepos first.");
  return r;
};

/** The repositories the services use. The web app binds Dexie, the server binds a request-scoped Postgres delegate. */
export const repos: Repos = {
  forGym: (tenantId) => active().forGym(tenantId),
  transaction: (tenantId, fn) => active().transaction(tenantId, fn),
  get global() {
    return active().global;
  },
};

/** Bound once at start-up: the implementation used when nothing else is swapped in. */
export function setDefaultRepos(next: Repos): void {
  fallback = next;
}

/** Tests can swap in another implementation; null goes back to the default. */
export function useRepos(next: Repos | null): void {
  current = next;
}
