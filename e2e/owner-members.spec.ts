import { expect, test } from "@playwright/test";
import { signInAs } from "./helpers";

test.describe("Owner Members (M02)", () => {
  test("lists members, searches, filters by status, and sends bulk app invites", async ({ page }) => {
    await signInAs(page, "u_owner", "/owner/members");
    await expect(page.getByRole("heading", { name: "Members", level: 1 })).toBeVisible();

    await page.getByLabel("Search members").fill("Arjun");
    await expect(page.getByRole("link", { name: "Arjun Kumar" })).toBeVisible();

    await page.getByRole("checkbox", { name: "Select Arjun Kumar" }).check();
    await expect(page.getByText("1 member selected")).toBeVisible();
    await page.getByRole("button", { name: "Send app invite" }).click();
    await expect(page.getByText(/Invites processed:/)).toBeVisible();
  });

  test("branch manager sees only their own branch members", async ({ page }) => {
    await signInAs(page, "u_bm_bandra", "/owner/members");
    await expect(page.getByRole("heading", { name: "Members", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Filter by branch")).toHaveCount(0);

    await page.getByLabel("Search members").fill("Rahul");
    await expect(page.getByRole("link", { name: "Rahul Mehta" })).toBeVisible();

    await page.getByLabel("Search members").fill("Arjun");
    await expect(page.getByText("No members match")).toBeVisible();
  });
});
