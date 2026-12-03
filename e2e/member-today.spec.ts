import { expect, test, type Page } from "@playwright/test";
import { signInAs } from "./helpers";

const card = (page: Page, name: string) => page.getByRole("region", { name });

test.describe("Today: Arjun (a workout today)", () => {
  test.beforeEach(async ({ page }) => signInAs(page, "u_member_arjun", "/m"));

  test("greets him, shows today’s workout from the new plan, and a Start button he can reach with a thumb", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /^Good (morning|afternoon|evening), Arjun$/, level: 1 })).toBeVisible();
    await expect(page.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} \w{3}$/).first()).toBeVisible(); // the small date line above the greeting
    const hero = card(page, "Upper body and core");
    await expect(hero.getByText(/^Today’s workout, week 2$/)).toBeVisible();
    await expect(hero.getByText(/5 exercises, about \d+ min/)).toBeVisible();
    await expect(hero.getByRole("list", { name: "Exercises" }).getByRole("listitem")).toHaveText(["01Dumbbell bench press", "02One-arm dumbbell row", "03Seated dumbbell press", "+2 more"]);
    await expect(hero.getByText(/^New plan from Coach Meera, \d+ \w{3}$/)).toBeVisible();
    const start = hero.getByRole("link", { name: "Start workout" });
    await expect(start).toBeVisible();
    // The Start button sits in the lower part of a phone screen where a thumb reaches.
    const box = (await start.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThan(300);
  });

  test("the primary workout action starts today’s workout", async ({ page, isMobile }) => {
    const startLink = isMobile
      ? page.getByRole("region", { name: "Upper body and core" }).getByRole("link", { name: "Start workout" })
      : page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Start today’s workout" });
    await expect(startLink).toBeVisible();
    await startLink.click();
    await expect(page).toHaveURL(/\/m\/workout\/\d{4}-\d{2}-\d{2}$/);
  });

  const glance = (page: Page) => page.getByRole("region", { name: "At a glance" });

  test("shows the week and the streak in one row, and the days of the week", async ({ page }) => {
    const rows = glance(page);
    await expect(rows.getByText("0 of 4 workouts this week")).toBeVisible();
    await expect(rows.getByText(/^\d+ weeks in a row$/)).toBeVisible();
    await expect(rows.getByRole("list", { name: "Days this week" })).toBeVisible();
  });

  test("shows the goal with its progress, linking to Progress", async ({ page }) => {
    const goal = glance(page).getByRole("link", { name: /\d+%, [\d.]+ .* to go/ });
    await expect(goal).toBeVisible();
    await expect(goal).toHaveAttribute("href", "/m/progress");
  });

  test("shows the next booking and the sessions left, linking to Book", async ({ page }) => {
    const row = glance(page).getByRole("link", { name: /sessions? left/ });
    await expect(row).toContainText("5 sessions left");
    await expect(row).toContainText(/(today|tomorrow|\w{3} \d{1,2} \w{3})/i);
    await expect(row).toHaveAttribute("href", "/m/book");
  });

  test("shows the new review as a row, which opens the Reviews section of Progress", async ({ page }) => {
    await glance(page).getByRole("link", { name: "New review from Coach Meera" }).click();
    await expect(page).toHaveURL(/\/m\/progress\/reviews$/);
  });

  test("has no membership card and no payment notice", async ({ page }) => {
    await expect(card(page, "Monthly Plus")).toHaveCount(0);
    await expect(page.getByLabel("Payment due")).toHaveCount(0);
  });
});

test.describe("Today: other states", () => {
  test("Priya: a rest day, the raised button is the check-in pass, and an overdue invoice is shown calmly", async ({ page, isMobile }) => {
    await signInAs(page, "u_member_priya", "/m");
    const hero = card(page, "Rest day");
    await expect(hero.getByText(/^Your next workout is Wed 18 Nov: Full body B\. Rest is part of the plan\.$/)).toBeVisible();
    if (!isMobile) {
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Check-in pass" })).toBeVisible();
    } else {
      await expect(page.getByRole("main").getByRole("link", { name: "Check-in pass", exact: true })).toBeVisible();
    }
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Start today’s workout/ })).toHaveCount(0);
    const due = page.getByLabel("Payment due");
    await expect(due).toContainText("of ₹2,950 was due 4 days ago.");
    await expect(due.getByRole("link", { name: "Pay ₹2,950" })).toHaveAttribute("href", /^\/m\/membership\?pay=inv_/);
    // Pay is the only button; the renewal waits until it is paid.
    await expect(page.getByRole("complementary", { name: "Membership ending soon" })).toHaveCount(0);
    await expect(page.getByText(/^Your membership ends on \d{1,2} \w{3}\. You can renew once this is paid\.$/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Renew" })).toHaveCount(0);
    // The rest day has one action, full width on a phone.
    const actions = hero.getByRole("link");
    await expect(actions).toHaveText(["Book a session"]);
    const box = (await hero.boundingBox())!;
    const phone = (page.viewportSize()?.width ?? 1440) < 640;
    const b = (await actions.first().boundingBox())!;
    if (phone) expect(b.width).toBeGreaterThan(box.width - 60);
    expect(b.height).toBeGreaterThanOrEqual(44);
    await expect(actions.first()).toHaveAttribute("href", "/m/book");
    // Money is never shown in red.
    expect(await due.evaluate((el) => getComputedStyle(el).color)).not.toMatch(/rgb\((1[6-9]\d|2\d\d), ([0-5]?\d), ([0-5]?\d)\)/);
  });

  test("Rahul: a frozen membership explains itself, pauses the streak, and offers no workout", async ({ page }) => {
    await signInAs(page, "u_member_rahul", "/m");
    await expect(page.getByRole("complementary", { name: "Membership frozen" })).toContainText("Your membership is frozen until");
    await expect(page.getByRole("complementary", { name: "Membership frozen" })).toContainText("nothing counts as missed");
    await expect(card(page, "Taking a break")).toBeVisible();
    await expect(page.getByRole("link", { name: /Start (today’s )?workout/ })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "At a glance" }).getByText("Streak paused")).toBeVisible();
  });

  test("Sneha: no plan yet, with her trainer’s name and no empty cards", async ({ page }) => {
    await signInAs(page, "u_member_sneha", "/m");
    const hero = card(page, "Your plan is on its way");
    await expect(hero).toContainText("Coach Meera is putting your plan together.");
    await expect(page.getByRole("region", { name: "At a glance" }).getByText("No workouts this week")).toBeVisible();
    await expect(page.getByText(/weeks? in a row/)).toHaveCount(0);
  });
});

test.describe("Today: loading and failing", () => {
  test("shows a placeholder while loading", async ({ page }) => {
    await signInAs(page, "u_member_arjun", "/m");
    await page.evaluate(() => localStorage.setItem("ember.demo.simulation", JSON.stringify({ minMs: 1500, maxMs: 1500, failureRate: 0 })));
    await page.reload();
    await expect(page.getByRole("status", { name: "Loading Home" })).toBeVisible();
    await expect(page.getByText(/^Good (morning|afternoon|evening), Arjun$/)).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole("status", { name: "Loading Home" })).toHaveCount(0);
  });

  test("says what went wrong and offers Try again when the server cannot be reached", async ({ page }) => {
    await signInAs(page, "u_member_arjun", "/m");
    await page.evaluate(() => localStorage.setItem("ember.demo.simulation", JSON.stringify({ minMs: 0, maxMs: 0, failureRate: 1 })));
    await page.reload();
    const alert = page.getByRole("alert");
    await expect(alert).toContainText("We couldn’t load Home", { timeout: 15_000 });
    await expect(alert).toContainText("We couldn’t reach the server. Check your connection and try again.");
    await page.evaluate(() => localStorage.setItem("ember.demo.simulation", JSON.stringify({ minMs: 0, maxMs: 0, failureRate: 0 })));
    await alert.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText(/^Good (morning|afternoon|evening), Arjun$/)).toBeVisible();
  });
});

test.describe("Today: layout", () => {
  for (const width of [360, 390, 1440]) {
    test(`fits at ${width}px with no sideways scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await signInAs(page, "u_member_arjun", "/m");
      await expect(card(page, "Upper body and core")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
    });
  }
  test("is readable with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await signInAs(page, "u_member_arjun", "/m");
    await expect(card(page, "Upper body and core")).toBeVisible();
    await expect(card(page, "At a glance").getByText(/workouts this week/)).toBeVisible();
  });
});

test("Home fits in about a screen and a half on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const who of ["u_member_arjun", "u_member_priya", "u_member_rahul", "u_member_sneha"]) {
    await signInAs(page, who, "/m");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "At a glance" })).toBeVisible();
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(height, who).toBeLessThanOrEqual(844 * 1.5);
  }
});
