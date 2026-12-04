/**
 * Account deletion: Better Auth's `beforeDelete` hook (src/lib/auth.ts)
 * refuses admins and wipes the user's data from our own collections.
 */
import { ObjectId } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { startTestDb, stopTestDb } from "@/test/test-db";

let mongo: typeof import("@/lib/db");
let beforeDelete: (user: object) => Promise<void>;

const USER = "delete-me";
const OTHER = "keep-me";

beforeAll(async () => {
  ({ mongo } = await startTestDb());
  const { auth } = await import("@/lib/auth");
  const hook = auth.options.user?.deleteUser?.beforeDelete;

  if (!hook) throw new Error("beforeDelete isn't configured");
  beforeDelete = (user) => hook(user as never);
}, 120_000);

afterAll(stopTestDb);

const count = (name: string, filter: object) => mongo.db.collection(name).countDocuments(filter);

beforeEach(async () => {
  for (const name of [
    "attempts",
    "userQuestionStats",
    "questions",
    "bookmarks",
    "questionReports",
  ]) {
    await mongo.db.collection(name).deleteMany({});
  }

  const questionId = new ObjectId();

  await mongo.db.collection("attempts").insertMany([
    { userId: USER, items: [] },
    { userId: null, guestId: "g", claimLock: { userId: USER }, items: [] },
    { userId: OTHER, items: [] },
  ]);
  await mongo.db.collection("userQuestionStats").insertMany([
    { userId: USER, questionId },
    { userId: OTHER, questionId },
  ]);
  await mongo.db.collection("bookmarks").insertMany([
    { userId: USER, questionId },
    { userId: OTHER, questionId },
  ]);
  await mongo.db.collection("questionReports").insertMany([
    { userId: USER, questionId, status: "open" },
    { userId: OTHER, questionId, status: "open" },
  ]);
  await mongo.db.collection("questions").insertMany([
    { _id: questionId, prompt: "Mine", authorId: USER },
    { prompt: "Theirs", authorId: OTHER },
  ]);
});

describe("account deletion", () => {
  it("removes the user's attempts, stats, bookmarks and reports and keeps their questions without an author", async () => {
    await beforeDelete({ id: USER, role: "user" });

    expect(await count("attempts", {})).toBe(1);
    expect(await count("attempts", { userId: OTHER })).toBe(1);
    expect(await count("userQuestionStats", { userId: USER })).toBe(0);
    expect(await count("userQuestionStats", { userId: OTHER })).toBe(1);
    expect(await count("bookmarks", { userId: USER })).toBe(0);
    expect(await count("bookmarks", { userId: OTHER })).toBe(1);
    expect(await count("questionReports", { userId: USER })).toBe(0);
    expect(await count("questionReports", { userId: OTHER })).toBe(1);
    expect(await count("questions", { prompt: "Mine", authorId: null })).toBe(1);
    expect(await count("questions", { authorId: OTHER })).toBe(1);
  });

  it("refuses an admin and keeps their data", async () => {
    await expect(beforeDelete({ id: USER, role: "admin" })).rejects.toMatchObject({
      body: { code: "ADMIN_CANNOT_DELETE" },
    });
    expect(await count("attempts", { userId: USER })).toBe(1);
  });
});
