import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The repository seam is being built one file at a time (docs/BACKEND.md, “Migration order”). This is the ratchet: it lists every file in `src/api/` that
 * still imports the Dexie database directly. The list may only get shorter. A new file must use `src/api/repo/`, and a file that has been converted
 * must be taken off this list, which is how a later change that brings `@/demo/db` back is caught.
 */
const STILL_ON_DEXIE = [
  "assessments.ts",
  "assignments.ts",
  "audit.ts",
  "book.ts",
  "bookings.ts",
  "branches.ts",
  "checkin.ts",
  "clients.ts",
  "coachLog.ts",
  "communications.ts",
  "context.ts",
  "creditsAdjust.ts",
  "dashboard.ts",
  "dayClose.ts",
  "demoLogins.ts",
  "desk.ts",
  "deskBookings.ts",
  "dues.ts",
  "finance.ts",
  "goals.ts",
  "library.ts",
  "lifecycle.ts",
  "me.ts",
  "member.ts",
  "memberImport.ts",
  "memberInvites.ts",
  "memberProfile.ts",
  "members.ts",
  "membership.ts",
  "newMember.ts",
  "numbering.ts",
  "pass.ts",
  "payments.ts",
  "plans.ts",
  "platform.ts",
  "policies.ts",
  "policyScreen.ts",
  "profile.ts",
  "programs.ts",
  "progress.ts",
  "ptPricing.ts",
  "receiptData.ts",
  "receipts.ts",
  "refunds.ts",
  "reports.ts",
  "review.ts",
  "schedule.ts",
  "sensitive.ts",
  "settings.ts",
  "staff.ts",
  "subscription.ts",
  "support.ts",
  "supportAccess.ts",
  "templates.ts",
  "trainer.ts",
  "usage.ts",
  "workout.ts",
  "workoutSummary.ts",
];

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const source = (f: string) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f);
const usesDb = (f: string) => /demo\/db["']/.test(readFileSync(f, "utf8"));

describe("who may import the database", () => {
  it("only the files on the list in src/api, and nothing new", () => {
    const now = files("src/api").filter((f) => source(f) && !f.startsWith("src/api/repo/dexie/") && usesDb(f)).map((f) => f.slice("src/api/".length)).sort();
    const listed = [...STILL_ON_DEXIE].sort();
    expect(now.filter((f) => !listed.includes(f)), "These files import @/demo/db but are not on the list. Use src/api/repo/ instead.").toEqual([]);
    expect(listed.filter((f) => !now.includes(f)), "These files no longer import @/demo/db. Take them off the list.").toEqual([]);
  });

  it("the Dexie repositories are the only code in src/api/repo that touches the database", () => {
    const bad = files("src/api/repo").filter((f) => source(f) && !f.startsWith("src/api/repo/dexie/") && usesDb(f));
    expect(bad).toEqual([]);
  });

  it("nothing outside src/api and src/demo imports the database (screens never touch storage)", () => {
    const bad = files("src").filter((f) => source(f) && !f.startsWith("src/api/") && !f.startsWith("src/demo/") && usesDb(f));
    expect(bad).toEqual([]);
  });
});
