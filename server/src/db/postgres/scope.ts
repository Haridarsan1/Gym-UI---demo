import { TenantMismatchError } from "@/api/repo/ports";

/** A write must carry this gym’s id. Anything else is a bug in the caller, so it stops here, before any SQL (row-level security is the backstop). */
export function assertOwn(tenantId: string, row: { tenantId: string | null }, what: string): void {
  if (row.tenantId !== tenantId) throw new TenantMismatchError(what);
}

/** Escapes `%`, `_` and `\` so a search term is matched literally inside LIKE. */
export const likeEscape = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Applies a patch to a record the way the Dexie implementation does: a field set to `undefined` is removed. */
export function applyPatch<T extends object>(current: T, patch: object): T {
  const next = { ...current, ...patch } as Record<string, unknown>;
  for (const k of Object.keys(patch)) if ((patch as Record<string, unknown>)[k] === undefined) delete next[k];
  return next as T;
}
