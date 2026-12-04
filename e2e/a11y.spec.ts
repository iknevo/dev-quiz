import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

import { setRole, signUp, startReactQuiz } from "./helpers";

/** Axe on the page as rendered, WCAG 2.x A/AA rules. */
async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // The decorative Pixel Blast canvas has no text to check.
    .exclude("canvas")
    .analyze();
  const summary = violations.map(
    (v) =>
      `${label}: ${v.id} (${v.impact}) ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(", ")}`
  );

  expect(summary).toEqual([]);
}

for (const theme of ["dark", "light"] as const) {
  test(`public pages pass axe in ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);

    for (const path of [
      "/",
      "/play",
      "/play/react",
      "/play/mix?track=webdev",
      "/sign-in",
      "/sign-up",
      "/no-such-page",
    ]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await audit(page, `${theme} ${path}`);
    }

    await startReactQuiz(page);
    await audit(page, `${theme} quiz`);
    await page
      .locator('[role=radiogroup] button, [role=group][aria-label^="Pick"] button')
      .first()
      .click();
    await page.getByRole("button", { name: "Submit" }).click();
    await page.getByRole("status").first().waitFor();
    await audit(page, `${theme} quiz answered`);
  });

  test(`signed-in and admin pages pass axe in ${theme} theme`, async ({ page }) => {
    const email = `axe-${theme}@e2e.dev`;

    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await signUp(page, `Axe ${theme}`, email);
    await setRole(email, "admin");

    for (const path of [
      "/profile",
      "/review",
      "/saved",
      "/settings",
      "/admin",
      "/admin/users",
      "/admin/categories",
      "/admin/questions",
      "/admin/questions/new",
      "/admin/questions/import",
      "/admin/reports",
    ]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await audit(page, `${theme} ${path}`);
    }
  });
}

test("the quiz plays with the keyboard alone", async ({ page }) => {
  // The skip link is the first stop and lands on the page's main content.
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);

  await startReactQuiz(page);
  await expect(page.getByText("Question 1 of 5", { exact: true })).toBeVisible();

  // 1 picks the first option, Enter submits, Enter again goes to the next question.
  await page.keyboard.press("1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
  await page.keyboard.press("Enter");

  // The new question takes focus, so screen readers announce it.
  await expect(page.getByLabel("Question 2 of 5")).toBeFocused();
});
