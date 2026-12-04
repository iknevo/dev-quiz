import { expect, test } from "@playwright/test";

import { signUp } from "./helpers";

test("a slow navigation shows the progress bar until the page arrives", async ({ page }) => {
  await page.goto("/play");
  await page.waitForLoadState("networkidle");

  // Hold the next page's server render (its RSC request) for a moment.
  await page.route(
    (url) => url.pathname === "/play/react",
    async (route) => {
      if (route.request().headers().rsc) await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    }
  );

  const bar = page.locator("[data-slot=nav-progress]");

  await expect(async () => {
    await page.getByRole("link", { name: /^React(?! Native)/ }).click({ timeout: 1000 });
    await expect(bar).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await page.waitForURL("/play/react");
  await expect(bar).toBeHidden();
});

test("/play keeps its loading screen to itself: unknown categories are still a 404", async ({
  page,
}) => {
  expect((await page.goto("/play"))?.status()).toBe(200);
  expect((await page.goto("/play/no-such-category"))?.status()).toBe(404);
});

test("the account menu's pages are real links", async ({ page }) => {
  await signUp(page, "Lina Links", "lina@e2e.dev");
  await page.goto("/play");

  await expect(async () => {
    await page
      .getByRole("button", { name: "Account menu for Lina Links" })
      .click({ timeout: 1000 });
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  for (const [name, href] of [
    ["Profile", "/profile"],
    ["Review mistakes", "/review"],
    ["Saved questions", "/saved"],
    ["Settings", "/settings"],
  ]) {
    await expect(page.getByRole("menuitem", { name })).toHaveAttribute("href", href);
  }

  await page.getByRole("menuitem", { name: "Saved questions" }).click();
  await page.waitForURL("/saved");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Saved questions");
});
