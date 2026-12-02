import { TenantMismatchError } from "@/api/repo/ports";

/** The row, only if it belongs to this gym. Another gym’s row looks exactly like a row that does not exist. */
export const own = <T extends { tenantId: string | null }>(tenantId: string, row: T | undefined): T | undefined => (row && row.tenantId === tenantId ? row : undefined);

export const ownAll = <T extends { tenantId: string | null }>(tenantId: string, rows: Array<T | undefined>): T[] => rows.filter((r): r is T => !!r && r.tenantId === tenantId);

/** A write must carry this gym’s id. Anything else is a bug, so it stops here rather than writing into another gym. */
export function assertOwn(tenantId: string, row: { tenantId: string | null }, what: string): void {
  if (row.tenantId !== tenantId) throw new TenantMismatchError(what);
}

/** Dates in the records are ISO strings that can carry different offsets, so ranges compare instants, not text. */
export const inRange = (iso: string, fromIso: string, toIso: string): boolean => {
  const t = Date.parse(iso);
  return t >= Date.parse(fromIso) && t < Date.parse(toIso);
};
