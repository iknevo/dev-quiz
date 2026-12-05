import { expect, test } from "@playwright/test";

import { db, playThrough, setRole, signIn, signUp, startReactQuiz } from "./helpers";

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
  // However many published React questions the seed has.
  const react = await db().collection("categories").findOne({ slug: "react" });
  const reactTotal = await db()
    .collection("questions")
    .countDocuments({ categoryId: react!._id, status: "published" });

  // Each section is a tab; the active one is kept in the URL.
  await profile.getByRole("tab", { name: "Categories" }).click();
  await expect(profile.getByRole("tabpanel")).toContainText(`seen 5 of ${reactTotal}`);
  await expect(page).toHaveURL(/\/profile\?tab=categories$/);

  await profile.getByRole("tab", { name: "History" }).click();
  await expect(profile.getByRole("tabpanel").locator("tbody tr")).toHaveCount(2);

  await page.reload();
  await expect(profile.getByRole("tab", { name: "History" })).toHaveAttribute(
    "aria-selected",
    "true"
  );
  await expect(profile.getByRole("tabpanel").locator("tbody tr")).toHaveCount(2);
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

test("save a question, practice saved ones, and report one to the admins", async ({
  page,
  browser,
}) => {
  await signUp(page, "Bo Bookmark", "bo@e2e.dev");

  await startReactQuiz(page);
  await page.getByRole("button", { name: "Save question for later" }).click();
  await expect(page.getByRole("button", { name: "Remove from saved questions" })).toBeVisible();
  await playThrough(page, () => false);

  await page.getByRole("button", { name: "Report a problem with this question" }).first().click();
  await page.getByText("Typo or formatting").click();
  await page.getByRole("dialog").locator("textarea").fill("A word is missing");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Thanks for the report")).toBeVisible();

  await page.goto("/saved");
  await expect(page.getByRole("main")).toContainText(/1\s+saved question/i);
  await page.getByRole("button", { name: "Practice saved" }).click();
  await page.waitForURL(/\/quiz\/[a-f0-9]{24}$/);
  await playThrough(page, () => true);
  await expect(page.getByRole("main")).toContainText("Saved questions");

  // An admin sees the report and resolves it.
  const context = await browser.newContext();
  const admin = await context.newPage();

  await signUp(admin, "Ada Admin", "ada-reports@e2e.dev");
  await setRole("ada-reports@e2e.dev", "admin");
  await admin.goto("/admin/reports");
  await expect(admin.getByRole("main")).toContainText("A word is missing");
  await expect(admin.getByRole("main")).toContainText("Bo Bookmark");
  await admin.getByRole("button", { name: "Resolve" }).click();
  await expect(admin.getByText("Report resolved")).toBeVisible();
  await expect(admin.getByRole("main")).toContainText("No open reports");
  await context.close();
});
