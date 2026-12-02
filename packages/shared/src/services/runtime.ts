import type { Principal } from "@/domain/permissions";
import type { Session } from "@/domain/session";

/**
 * What differs between the demo (in the browser) and the server. The demo registers its network delay, seeding, the second gym and
 * support access; the server registers nothing, because there the data is already in Postgres.
 */
export interface ServiceRuntime {
  /** Runs first on every call, before anyone is identified. */
  beforeCall?(session: Session): Promise<void>;
  /** Runs once the caller is known. */
  afterPrincipal?(principal: Principal): Promise<void>;
  supportPrincipal?(userId: string, supportSessionId: string): Promise<Principal>;
}

const current: { value: ServiceRuntime } = { value: {} };

/** Read on every call, so a runtime set after this module loads is still used. */
export const runtime: ServiceRuntime = {
  beforeCall: (s) => current.value.beforeCall?.(s) ?? Promise.resolve(),
  afterPrincipal: (p) => current.value.afterPrincipal?.(p) ?? Promise.resolve(),
  get supportPrincipal() {
    return current.value.supportPrincipal;
  },
};

export function setServiceRuntime(next: ServiceRuntime): void {
  current.value = next;
}
