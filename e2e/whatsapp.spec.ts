import { expect, test } from "@playwright/test";
import { expectNoSeriousViolations, readStore, signInAs } from "./helpers";

test.describe("WhatsApp links and templates", () => {
  test("desk sends a dues reminder on WhatsApp, logs 'WhatsApp opened by <staff>', and disables without a valid phone", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAs(page, "u_desk_bandra", "/desk/dues");

    await expect(page.getByRole("heading", { name: "Dues", level: 1 })).toBeVisible();
    await expectNoSeriousViolations(page, "desk dues with WhatsApp");

    // Stub window.open so WhatsApp is not opened externally, and capture arguments.
    await page.evaluate(() => {
      const w = window as unknown as { __waCalls: Array<{ url: string; target?: string; features?: string }> };
      w.__waCalls = [];
      window.open = ((url?: string | URL, target?: string, features?: string) => {
        w.__waCalls.push({ url: String(url ?? ""), target, features });
        return null;
      }) as typeof window.open;
    });

    const firstWaBtn = page.getByRole("button", { name: /^Send on WhatsApp:/ }).first();
    await expect(firstWaBtn).toBeEnabled();
    await firstWaBtn.click();

    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __waCalls: Array<{ url: string }> }).__waCalls.length),
      )
      .toBe(1);

    const call = await page.evaluate(
      () => (window as unknown as { __waCalls: Array<{ url: string; target?: string; features?: string }> }).__waCalls[0]!,
    );
    expect(call.url).toMatch(/^https:\/\/wa\.me\/91\d{10}\?text=/);
    expect(call.target).toBe("_blank");
    expect(call.features).toContain("noopener");

    // Assert communications log entry has channel "whatsapp", status "opened", and "WhatsApp opened by <staff>"
    const log = await readStore(page, "emailLog");
    const waEntry = log.find((e) => e.channel === "whatsapp" && e.status === "opened");
    expect(waEntry).toBeDefined();
    expect(String(waEntry!.detail)).toMatch(/^WhatsApp opened by /);

    // Also verify it appears in Owner -> Communications delivery log
    await signInAs(page, "u_owner", "/owner/communications");
    await expect(page.getByText(/WhatsApp:/).first()).toBeVisible();

    // Now invalidate a due member's phone number and verify the button is disabled with a tooltip
    await signInAs(page, "u_desk_bandra", "/desk/dues");
    const memberId = String(waEntry!.memberId);
    await page.evaluate(
      (id) =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("ember-demo");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction("members", "readwrite");
            const store = tx.objectStore("members");
            const get = store.get(id);
            get.onsuccess = () => {
              const row = get.result as Record<string, unknown> | undefined;
              if (row) {
                row.phone = "123";
                store.put(row);
              }
            };
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => reject(tx.error);
          };
        }),
      memberId,
    );

    await page.reload();
    await expect(page.getByRole("heading", { name: "Dues", level: 1 })).toBeVisible();
    const disabledBtn = page.getByRole("button", { name: /\(no valid phone number\)/ }).first();
    await expect(disabledBtn).toBeDisabled();
    await expect(page.getByText("No valid phone number on file").first()).toBeAttached();
  });

  test("members never see the Send on WhatsApp button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAs(page, "u_member_arjun", "/m/notifications");
    await expect(page.getByRole("heading", { name: "Notifications", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /Send on WhatsApp/ })).toHaveCount(0);
  });
});
