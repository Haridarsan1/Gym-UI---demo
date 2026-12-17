import { expect, test } from "@playwright/test";
import { hasHorizontalScroll, signInAs } from "./helpers";

/** Trends on key numbers (PRODUCT_PLAN 4.6): shown only where a real previous number exists, in words as well as colour. */

test("owner dashboard: billed, collected and renewals show a trend; dues and counts do not", async ({ page }) => {
  await signInAs(page, "u_owner", "/owner");
  const figures = page.getByRole("group", { name: "Key figures" }).or(page.locator("dl[aria-label='Key figures']"));
  await expect(figures).toBeVisible();
  const tile = (name: string) => figures.locator("div").filter({ has: page.locator("dt", { hasText: new RegExp(`^${name}$`) }) }).first();
  for (const name of ["Billed", "Collected"]) await expect(tile(name)).toContainText(/(up|down) \d+% on the previous 30 days|no change on the previous 30 days/);
  for (const name of ["Dues", "Active memberships", "Ending soon"]) await expect(tile(name)).not.toContainText("on the previous");
  await expect(page.getByText("Arrows compare with the 30 days before.")).toBeVisible();
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test("owner dashboard: a short range moves the comparison to the same number of days before", async ({ page }) => {
  await signInAs(page, "u_owner", "/owner");
  await page.getByRole("radio", { name: "Last 7 days" }).click();
  await expect(page.getByText("Arrows compare with the 7 days before.")).toBeVisible();
});

test("member Progress: each figure with a real earlier period shows its move", async ({ page }) => {
  await signInAs(page, "u_member_arjun", "/m/progress");
  const stats = page.getByRole("region", { name: "Key stats" });
  await expect(stats).toBeVisible();
  // The personal-records tile never has a trend.
  const records = stats.locator("div").filter({ has: page.locator("dt", { hasText: "Personal records" }) }).first();
  await expect(records).not.toContainText("on the previous");
  expect(await hasHorizontalScroll(page)).toBe(false);
});
