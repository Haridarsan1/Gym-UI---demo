import { expect, test, type Page } from "@playwright/test";
import { readStore, signInAs } from "./helpers";

const alerts = (page: Page) => page.getByRole("list", { name: "Alerts" });
const reminders = async (page: Page) => (await readStore(page, "emailLog")).filter((e) => e.template === "payment_reminder");

test.describe("Needs attention as action cards", () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, "u_owner", "/owner");
    await expect(alerts(page)).toBeVisible();
  });

  test("each card has the number, the words and a button; money owed comes first", async ({ page }) => {
    const cards = alerts(page).getByRole("listitem");
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    await expect(cards.first()).toContainText("overdue");
    await expect(cards.first().getByRole("button", { name: "Remind them" })).toBeVisible();
    for (const b of await alerts(page).getByRole("button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(cards.first().locator("[aria-hidden='true']").first()).toHaveText(/^\d+$/); // the big number; the sentence says it for a screen reader
  });

  test("Remind them on overdue invoices asks first, sends one email each, logs it, and a second press sends none", async ({ page }) => {
    const before = (await reminders(page)).length;
    const audits = async () => (await readStore(page, "auditEvents")).filter((e) => (e.details as { reminder?: boolean } | undefined)?.reminder).length;
    const auditBefore = await audits();
    await alerts(page).getByRole("listitem").first().getByRole("button", { name: "Remind them" }).click();
    const sheet = page.getByRole("dialog", { name: "Send reminders" });
    await expect(sheet.getByRole("heading", { name: /^Remind \d+ members?\?$/ })).toBeVisible();
    await expect(sheet).toContainText("audit log");
    await sheet.getByRole("button", { name: "Cancel" }).click();
    expect((await reminders(page)).length).toBe(before); // asking is not sending
    await alerts(page).getByRole("listitem").first().getByRole("button", { name: "Remind them" }).click();
    await page.getByRole("dialog", { name: "Send reminders" }).getByRole("button", { name: "Send reminders" }).click();
    await expect(page.getByText(/^\d+ sent/)).toBeVisible();
    const after = (await reminders(page)).length;
    expect(after).toBeGreaterThan(before);
    expect(await audits()).toBe(auditBefore + (after - before));
    // Again: every invoice is cooling off, so nothing more goes.
    await alerts(page).getByRole("listitem").first().getByRole("button", { name: "Remind them" }).click();
    await page.getByRole("dialog", { name: "Send reminders" }).getByRole("button", { name: "Send reminders" }).click();
    await expect(page.getByText(/^0 sent/)).toBeVisible();
    expect((await reminders(page)).length).toBe(after);
  });

  test("Remind them on ending memberships says who it goes to before sending", async ({ page }) => {
    const card = alerts(page).getByRole("listitem").filter({ hasText: "end within" });
    await card.getByRole("button", { name: "Remind them" }).click();
    const sheet = page.getByRole("dialog", { name: "Send reminders" });
    await expect(sheet.getByRole("heading", { name: /^Remind \d+ members? to renew\?$/ })).toBeVisible();
    await sheet.getByRole("button", { name: /^Send to \d+$/ }).click();
    await expect(page.getByText(/^\d+ sent/)).toBeVisible();
    const log = await readStore(page, "emailLog");
    expect(log.some((e) => e.template === "renewal_reminder")).toBe(true);
  });

  test("a card that only finance can act on opens the list that has the work", async ({ page }) => {
    const refunds = alerts(page).getByRole("link", { name: "Review requests" });
    if (await refunds.count()) {
      await refunds.click();
      await expect(page).toHaveURL(/\/owner\/reports\?report=refunds/);
    }
  });
});
