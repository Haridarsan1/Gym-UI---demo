import { ensureSeeded, ensureTraining } from "@/demo";
import { simulateNetwork } from "@/demo/simulate";
import { setServiceRuntime } from "@/api/runtime";
import { LOTUS_TENANT_ID } from "@/app/demoAccounts";

/** What the demo needs around every API call: a network-like delay, the demo data, the second gym and support access. */
export function installDemoRuntime(): void {
  setServiceRuntime({
    async beforeCall(session) {
      await simulateNetwork();
      await ensureSeeded();
      // The second demo gym and Ember’s invoices to the gyms are built when someone first needs them, not on a member’s first visit.
      const lotus = session.tenantId === LOTUS_TENANT_ID || session.role === "platform_admin";
      const invoices = session.role === "owner" || session.role === "platform_admin";
      if (lotus || invoices) {
        const second = await import("@/demo/second");
        if (lotus) await second.ensureLotus();
        if (invoices) await second.ensureSaasInvoices();
      }
    },
    // Training data is for the member and trainer apps; nobody else downloads or builds it.
    async afterPrincipal(principal) {
      if (principal.role === "member" || principal.role === "trainer") await ensureTraining();
    },
    async supportPrincipal(userId, supportSessionId) {
      return (await import("@/api/supportAccess")).supportPrincipal(userId, supportSessionId);
    },
  });
}
