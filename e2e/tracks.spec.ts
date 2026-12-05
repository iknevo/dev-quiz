import { expect, test } from "@playwright/test";

import { db, setRole, signUp } from "./helpers";

test("each track has its own section and mixed quiz", async ({ browser }) => {
  const admin = await browser.newPage();

  await signUp(admin, "Tara Tracks", "tara@e2e.dev");
  await setRole("tara@e2e.dev", "admin");

  // A "Lab" track with one category and one question, created in the admin. (Not
  // "Data" or "SQL": the seed has those.)
  await admin.goto("/admin/tracks");
  await expect(async () => {
    await admin.getByRole("button", { name: "New track" }).click({ timeout: 1000 });
    await expect(admin.locator("#category-name")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#category-name", "Lab");
  await admin.getByRole("switch").click();
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await expect(admin.getByText("Track created").first()).toBeVisible();

  await admin.goto("/admin/categories");
  await expect(async () => {
    await admin.getByRole("button", { name: "Add to Lab" }).click({ timeout: 1000 });
    await expect(admin.locator("#category-name")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#category-name", "Lab work");
  await admin.getByRole("dialog").getByRole("switch").click();
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await expect(admin.getByText("Category created").first()).toBeVisible();

  const work = await db().collection("categories").findOne({ slug: "lab-work" });
  const lab = await db().collection("tracks").findOne({ slug: "lab" });

  expect(work?.trackId.equals(lab?._id)).toBe(true);
  await db()
    .collection("questions")
    .insertOne({
      categoryId: work!._id,
      type: "single",
      prompt: "What does SELECT DISTINCT remove?",
      code: null,
      options: [
        { id: "o1", text: "Duplicate rows" },
        { id: "o2", text: "Null columns" },
      ],
      correctOptionIds: ["o1"],
      explanation: "DISTINCT keeps one copy of each identical row.",
      difficulty: "easy",
      tags: [],
      references: [],
      status: "published",
      contentHash: "e2e-sql-distinct",
      stats: { answered: 0, correct: 0 },
      authorId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  // The play screen: one section per track (the new one last), and Lab's mix only
  // draws from Lab.
  const page = await browser.newPage();

  await page.goto("/play");
  const sections = page.getByRole("heading", { level: 2 });

  await expect(sections.first()).toHaveText("Web development");
  await expect(sections.last()).toHaveText("Lab");
  await expect(page.getByRole("link", { name: /Mix Web development/ })).toBeVisible();

  // The search box filters the page as you type.
  const search = page.getByRole("searchbox", { name: "Search tracks and categories" });

  await search.fill("lab work");
  await expect(sections).toHaveText(["Lab"]);
  await expect(page.getByRole("link", { name: /Lab work/ })).toBeVisible();
  await search.fill("no such topic");
  await expect(page.getByRole("main")).toContainText("No track or category matches");
  await search.fill("");
  await expect(sections.first()).toHaveText("Web development");

  await page.goto("/play/mix?track=lab");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mixed · Lab");
  await expect(page.getByRole("main")).toContainText(/Any\s*1/);

  expect((await page.goto("/play/mix?track=nope"))?.status()).toBe(404);

  // Leave the shared database as later specs expect it.
  await db().collection("questions").deleteOne({ contentHash: "e2e-sql-distinct" });
  await db().collection("categories").deleteOne({ _id: work!._id });
  await db().collection("tracks").deleteOne({ _id: lab!._id });
});
