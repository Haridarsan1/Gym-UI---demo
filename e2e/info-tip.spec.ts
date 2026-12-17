import { expect, test } from "@playwright/test";
import { hasHorizontalScroll, signInAs } from "./helpers";

/** The ⓘ tap: chart explanations are behind it, it works by touch and keyboard, and it is a 44 px target. */

test("Progress: a chart’s explanation is behind its ⓘ, not in a paragraph", async ({ page }) => {
  await signInAs(page, "u_member_arjun", "/m/progress?tab=training");
  await expect(page.getByRole("heading", { name: "Workout completion", level: 2 })).toBeVisible();
  const card = page.getByRole("region", { name: "Workout completion" });
  await expect(card).not.toContainText("whose dates have passed");
  const tip = card.getByRole("button", { name: "About workout completion" });
  const box = (await tip.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(43.5);
  expect(box.height).toBeGreaterThanOrEqual(43.5);
  await tip.click();
  await expect(tip).toHaveAttribute("aria-expanded", "true");
  await expect(card.getByRole("note")).toContainText("whose dates have passed");
  expect(await hasHorizontalScroll(page)).toBe(false);
  // Escape closes it, and so does a tap somewhere else.
  await page.keyboard.press("Escape");
  await expect(card.getByRole("note")).toHaveCount(0);
  await tip.click();
  await page.getByRole("heading", { name: "Progress", level: 1 }).click();
  await expect(card.getByRole("note")).toHaveCount(0);
});

test("Progress: the ⓘ works from the keyboard", async ({ page }) => {
  await signInAs(page, "u_member_arjun", "/m/progress?tab=training");
  const tip = page.getByRole("region", { name: "Workout completion" }).getByRole("button", { name: "About workout completion" });
  await tip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("note")).toBeVisible();
});
