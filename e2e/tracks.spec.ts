import { expect, test } from "@playwright/test";

import { db, setRole, signUp } from "./helpers";

test("each track has its own section and mixed quiz", async ({ browser }) => {
  const admin = await browser.newPage();

  await signUp(admin, "Tara Tracks", "tara@e2e.dev");
  await setRole("tara@e2e.dev", "admin");

  // A "Data" track with one category and one question, created in the admin.
  await admin.goto("/admin/tracks");
  await expect(async () => {
    await admin.getByRole("button", { name: "New track" }).click({ timeout: 1000 });
    await expect(admin.locator("#category-name")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#category-name", "Data");
  await admin.getByRole("switch").click();
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await expect(admin.getByText("Track created").first()).toBeVisible();

  await admin.goto("/admin/categories");
  await expect(async () => {
    await admin.getByRole("button", { name: "Add to Data" }).click({ timeout: 1000 });
    await expect(admin.locator("#category-name")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#category-name", "SQL");
  await admin.getByRole("dialog").getByRole("switch").click();
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await expect(admin.getByText("Category created").first()).toBeVisible();

  const sql = await db().collection("categories").findOne({ slug: "sql" });
  const data = await db().collection("tracks").findOne({ slug: "data" });

  expect(sql?.trackId.equals(data?._id)).toBe(true);
  await db()
    .collection("questions")
    .insertOne({
      categoryId: sql!._id,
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

  // The play screen: one section per track, and Data's mix only draws from Data.
  const page = await browser.newPage();

  await page.goto("/play");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Web development", "Data"]);
  await expect(page.getByRole("link", { name: /Mix Web development/ })).toBeVisible();

  await page.goto("/play/mix?track=data");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mixed · Data");
  await expect(page.getByRole("main")).toContainText("Any · 1");

  expect((await page.goto("/play/mix?track=nope"))?.status()).toBe(404);

  // Leave the shared database as later specs expect it.
  await db().collection("questions").deleteOne({ contentHash: "e2e-sql-distinct" });
  await db().collection("categories").deleteOne({ _id: sql!._id });
  await db().collection("tracks").deleteOne({ _id: data!._id });
});
