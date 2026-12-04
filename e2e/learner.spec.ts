import { expect, test } from "@playwright/test";

import { playThrough, signIn, signUp, startReactQuiz } from "./helpers";

test("missed questions go to review, a review clears them, the profile counts it all", async ({
  page,
}) => {
  await signUp(page, "Lena Learner", "lena@e2e.dev");

  await page.goto("/review");
  await expect(page.getByRole("main")).toContainText("Nothing to review");

  await startReactQuiz(page);
  await playThrough(page, (i) => i !== 1 && i !== 3);
  await expect(page.getByRole("main")).toContainText("2 questions added to your review list");

  await page.getByRole("link", { name: "Review mistakes" }).click();
  await expect(page.getByRole("main")).toContainText(/2\s+questions to review/i);
  await page.getByRole("button", { name: "Review all" }).click();
  await page.waitForURL(/\/quiz\/[a-f0-9]{24}$/);
  await playThrough(page, () => true);
  await expect(page.getByRole("main")).toContainText("Cleared 2 of 2");

  await page.goto("/review");
  await expect(page.getByRole("main")).toContainText("Nothing to review");

  await page.goto("/profile");

  const profile = page.getByRole("main");

  await expect(profile).toContainText(/quizzes\s*2/i);
  await expect(profile).toContainText(/answered\s*7/i);
  await expect(profile).toContainText("seen 5 of 15");
  await expect(profile.locator("tbody tr")).toHaveCount(2);
});

test("a guest's quiz moves to the account after signing in", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  // An account to sign in to, from a separate browser.
  const signup = await browser.newPage();

  await signUp(signup, "Gus Guest", "gus@e2e.dev");
  await signup.close();

  await startReactQuiz(page);
  await playThrough(page, () => true);
  await expect(page.getByRole("main")).toContainText("Playing as a guest");

  const results = page.url();

  await signIn(page, "gus@e2e.dev");
  await page.waitForURL("/profile");
  await expect(page.getByRole("main")).toContainText(/quizzes\s*1/i);

  await page.goto(results);
  await expect(page.getByRole("main")).not.toContainText("Playing as a guest");
  await context.close();
});
