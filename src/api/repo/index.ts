import { dexieRepos } from "@/api/repo/dexie";
import type { Repos } from "@/api/repo/ports";

export * from "@/api/repo/ports";

let current: Repos = dexieRepos;

/** The repositories the API uses. Demo mode: Dexie. Tests can swap in another with `useRepos`. */
export const repos: Repos = {
  forGym: (tenantId) => current.forGym(tenantId),
  transaction: (tenantId, fn) => current.transaction(tenantId, fn),
  get global() {
    return current.global;
  },
};

export function useRepos(next: Repos | null): void {
  current = next ?? dexieRepos;
}
