import { expect, test } from "@playwright/test";
import { hasHorizontalScroll, signInAs } from "./helpers";

test.describe("Exercises", () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, "u_member_arjun", "/m/exercises");
    await expect(page.getByRole("heading", { name: "Exercises", level: 1 })).toBeVisible();
  });

  test("shows the kinds of exercise as tiles with counts, and the list under them", async ({ page }) => {
    const tiles = page.getByRole("group", { name: "Kind of exercise" }).getByRole("button");
    await expect(tiles.first()).toBeVisible();
    const names = await tiles.evaluateAll((els) => els.map((e) => e.querySelector("span + span > span")?.textContent));
    expect(names).toEqual([...names].sort((a, b) => ["Strength", "Cardio", "Mobility", "Class"].indexOf(a!) - ["Strength", "Cardio", "Mobility", "Class"].indexOf(b!)));
    await expect(tiles.first()).toContainText(/\d+ exercises/);
    await expect(page.getByRole("heading", { name: "All exercises", level: 2 })).toBeVisible();
  });

  test("a tile filters the list, is in the address, and a tap on it again clears it", async ({ page }) => {
    const list = page.getByRole("region", { name: "Exercises" });
    const total = Number(await list.getByRole("heading", { level: 2 }).locator("xpath=following-sibling::div//span").first().textContent());
    await page.getByRole("button", { name: /^Mobility/ }).click();
    await expect(page).toHaveURL(/category=mobility/);
    await expect(page.getByRole("button", { name: /^Mobility/ })).toHaveAttribute("aria-pressed", "true");
    await expect(list.getByRole("heading", { name: "Mobility", level: 2 })).toBeVisible();
    for (const chip of await list.getByRole("listitem").getByText(/^(Strength|Cardio|Mobility|Class)$/).allTextContents()) expect(chip).toBe("Mobility");
    await page.getByRole("button", { name: /^Mobility/ }).click();
    await expect(page).not.toHaveURL(/category=/);
    await expect(list.getByRole("heading", { name: "All exercises", level: 2 })).toBeVisible();
    expect(total).toBeGreaterThan(0);
  });

  test("search finds an exercise across all kinds and each row opens its 3D demonstration", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Search exercises" }).fill("squat");
    const rows = page.getByRole("region", { name: "Exercises" }).getByRole("listitem");
    await expect(rows.first()).toContainText(/squat/i);
    await rows.first().getByRole("link").click();
    await expect(page).toHaveURL(/\/m\/workout\/learn\/ex_/);
  });

  test("a search with no match says so and Clear brings the list back", async ({ page }) => {
    await page.getByRole("searchbox", { name: "Search exercises" }).fill("zzzz");
    await expect(page.getByText("No exercises found")).toBeVisible();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByRole("region", { name: "Exercises" }).getByRole("listitem").first()).toBeVisible();
  });

  test("long lists show twelve and See all opens the rest", async ({ page }) => {
    const rows = page.getByRole("region", { name: "Exercises" }).getByRole("listitem");
    const seeAll = page.getByRole("button", { name: /^See all \d+$/ });
    if (await seeAll.count()) {
      await expect(rows).toHaveCount(12);
      await seeAll.click();
      expect(await rows.count()).toBeGreaterThan(12);
    }
  });

  test("today’s workout is one row, and the page fits at 390 px with big targets", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("link", { name: /^Today: Upper body and core/ })).toHaveAttribute("href", /\/m\/workout\/\d{4}-\d{2}-\d{2}$/);
    expect(await hasHorizontalScroll(page)).toBe(false);
    for (const t of await page.getByRole("group", { name: "Kind of exercise" }).getByRole("button").all()) expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});
