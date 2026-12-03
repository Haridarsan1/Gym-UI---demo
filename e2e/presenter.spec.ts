import { expect, test } from "@playwright/test";
import { expectNoSeriousViolations, signInAs } from "./helpers";

/** Presenter mode: the demo-only controls are hidden by default and shown when it is switched on (PRODUCT_PLAN 4.4). */

const DEMO_ONLY = /Demo controls|Make payments fail|Send this event again|Scan my pass at the door|mail server refuse|Demo: switch role|Reset demo data|gw_evt_|Demo gateway/;

test("with presenter mode off, no screen shows a demo-only control", async ({ page }) => {
  for (const [user, path] of [["u_member_arjun", "/m/membership"], ["u_member_arjun", "/m/pass"], ["u_owner", "/owner/communications"]] as const) {
    await signInAs(page, user, path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    expect(await page.locator("body").innerText(), `${path} shows a demo-only control`).not.toMatch(DEMO_ONLY);
    await page.getByRole("button", { name: /Account menu/ }).first().click();
    expect(await page.locator("body").innerText(), `${path} account menu`).not.toMatch(DEMO_ONLY);
    await page.keyboard.press("Escape");
  }
});

test("Shift and P three times switches it on and off, and says so", async ({ page }) => {
  await signInAs(page, "u_member_arjun", "/m/pass");
  await expect(page.getByRole("region", { name: "Demo controls" })).toHaveCount(0);
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+P");
  await expect(page.getByRole("status").filter({ hasText: "Presenter mode is on" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Demo controls" })).toBeVisible();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+P");
  await expect(page.getByRole("status").filter({ hasText: "Presenter mode is off" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Demo controls" })).toHaveCount(0);
});

test("two presses are not enough, and typing in a field never counts", async ({ page }) => {
  await signInAs(page, "u_desk_andheri", "/desk");
  await page.keyboard.press("Shift+P");
  await page.keyboard.press("Shift+P");
  await page.locator("input:visible").first().focus();
  await page.keyboard.press("Shift+P");
  await page.getByRole("button", { name: /Account menu/ }).first().click();
  await expect(page.getByRole("button", { name: "Reset demo data" })).toHaveCount(0);
});

test("the demo guide has the switch, and it shows the role switcher and reset in the account menu", async ({ page }) => {
  await page.goto("/demo");
  const sw = page.getByRole("switch", { name: "Presenter mode" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await expectNoSeriousViolations(page, "demo guide");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Start: See the dashboard as the owner" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: /Account menu/ }).click();
  await expect(page.getByText("Demo: switch role")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset demo data" })).toBeVisible();
});
