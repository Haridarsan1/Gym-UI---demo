import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test.describe("Trainer Me (S04)", () => {
  test("shows trainer profile and saves notification preferences across reload", async ({ page }) => {
    await signInAs(page, "u_trainer_meera", "/t/me");
    await expect(page.getByRole("heading", { name: "Me", level: 1 })).toBeVisible();

    const profile = page.getByRole("region", { name: "Meera Joshi" });
    await expect(profile).toContainText("meera.joshi@pulsefitness.in");
    await expect(profile).toContainText("Andheri, Bandra");

    const reminders = page.getByRole("switch", { name: "Session bookings and reminders" });
    await expect(reminders).toHaveAttribute("aria-checked", "true");
    await reminders.click();
    await expect(reminders).toHaveAttribute("aria-checked", "false");

    await page.reload();
    await expect(page.getByRole("switch", { name: "Session bookings and reminders" })).toHaveAttribute("aria-checked", "false");
  });
});
