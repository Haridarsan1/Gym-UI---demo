import { expect, test } from "@playwright/test";
import { expectNoSeriousViolations, signInAs } from "./helpers";

test.describe("Notifications inbox", () => {
  test("phone: bell opens full-screen inbox, tapping an item opens target screen, and mark all read works", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAs(page, "u_member_arjun", "/m");

    const bell = page.getByRole("button", { name: /Notifications, \d+ unread/ });
    await expect(bell).toBeVisible();
    await bell.click();

    await expect(page).toHaveURL(/\/m\/notifications$/);
    await expect(page.getByRole("heading", { name: "Notifications", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Earlier" })).toBeVisible();
    await expectNoSeriousViolations(page, "member notifications phone");

    // Tap the unread shared review notification -> navigates to /m/progress/reviews and marks read
    await page.getByRole("button", { name: /Coach Meera shared a new review/ }).click();
    await expect(page).toHaveURL(/\/m\/progress\/reviews$/);

    // Trainer Meera has 2 unread notifications: test Mark all as read
    await signInAs(page, "u_trainer_meera", "/t");
    await page.getByRole("button", { name: /Notifications, \d+ unread/ }).click();
    await expect(page).toHaveURL(/\/t\/notifications$/);
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByText("All caught up")).toBeVisible();
  });

  test("desktop: booking action creates a notification and bell opens a right-hand Sheet", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, "u_member_arjun", "/m/book");

    // Book a new session (inline on desktop)
    await page.getByRole("button", { name: "Book a session" }).click();
    await page.getByRole("list", { name: "Trainers" }).getByRole("listitem").first().getByRole("button").click();
    await page.getByRole("list", { name: /^Times on/ }).locator("button:not([disabled])").first().click();
    await page.getByRole("button", { name: "Confirm booking" }).click();
    await expect(page.getByText("Session booked", { exact: true })).toBeVisible();

    // Open bell -> right-hand Sheet on 640px+
    await page.getByRole("button", { name: /Notifications, \d+ unread/ }).click();
    const sheet = page.getByRole("dialog", { name: "Notifications" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: /Session booked with/ }).first()).toBeVisible();
    await expectNoSeriousViolations(page, "member notifications desktop sheet");

    await sheet.getByRole("button", { name: "Mark all as read" }).click();
    await expect(sheet.getByText("All caught up")).toBeVisible();
  });
});
