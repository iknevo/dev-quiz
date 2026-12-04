/** The one-track → many-tracks catalog migration, against the in-memory replica set. */
import { ObjectId } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { migrateCatalog } from "./migrate-catalog";
import { startTestDb, stopTestDb } from "@/test/test-db";

let mongo: typeof import("@/lib/db");

beforeAll(async () => {
  ({ mongo } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

async function oldCatalog() {
  const db = mongo.db;

  await Promise.all(
    ["tracks", "categories", "questions", "attempts", "submissions"].map((c) =>
      db.collection(c).deleteMany({})
    )
  );

  const webdev = new ObjectId();
  const frontend = new ObjectId();

  await db.collection("tracks").insertMany([
    { _id: webdev, slug: "webdev", order: 0 },
    { _id: frontend, slug: "frontend", order: 1 },
  ]);

  const ids = {
    react: new ObjectId(),
    nextjs: new ObjectId(),
    css: new ObjectId(),
    frontend: new ObjectId(),
    backend: new ObjectId(),
  };

  await db
    .collection("categories")
    .insertMany(
      Object.entries(ids).map(([slug, _id], order) => ({ _id, slug, trackId: webdev, order }))
    );

  return { db, webdev, frontend, ids };
}

describe("migrateCatalog", () => {
  it("moves React and Next.js to Frontend frameworks and drops the empty placeholders, once", async () => {
    const { db, webdev, frontend } = await oldCatalog();
    const categories = db.collection("categories");

    expect(await migrateCatalog(db)).toEqual({
      categoriesMoved: 2,
      placeholdersDeleted: ["frontend", "backend"],
    });
    expect(await categories.findOne({ slug: "react" })).toMatchObject({ trackId: frontend });
    expect(await categories.findOne({ slug: "nextjs" })).toMatchObject({ trackId: frontend });
    expect(await categories.findOne({ slug: "css" })).toMatchObject({ trackId: webdev });
    expect(await categories.countDocuments({ slug: { $in: ["frontend", "backend"] } })).toBe(0);

    expect(await migrateCatalog(db)).toEqual({ categoriesMoved: 0, placeholdersDeleted: [] });
  });

  it("leaves a category an admin already moved elsewhere", async () => {
    const { db, ids } = await oldCatalog();
    const elsewhere = new ObjectId();

    await db.collection("tracks").insertOne({ _id: elsewhere, slug: "mine", order: 2 });
    await db
      .collection("categories")
      .updateOne({ _id: ids.react }, { $set: { trackId: elsewhere } });

    expect((await migrateCatalog(db)).categoriesMoved).toBe(1);
    expect(await db.collection("categories").findOne({ _id: ids.react })).toMatchObject({
      trackId: elsewhere,
    });
  });

  it("keeps a placeholder that something points at", async () => {
    const { db, ids } = await oldCatalog();

    await db.collection("questions").insertOne({ categoryId: ids.frontend });
    await db
      .collection("submissions")
      .insertOne({ items: [{ fields: { categoryId: ids.backend } }] });

    expect((await migrateCatalog(db)).placeholdersDeleted).toEqual([]);
    expect(
      await db
        .collection("categories")
        .countDocuments({ _id: { $in: [ids.frontend, ids.backend] } })
    ).toBe(2);
  });

  it("does nothing before the Frontend frameworks track exists", async () => {
    const { db, webdev } = await oldCatalog();

    await db.collection("tracks").deleteOne({ slug: "frontend" });

    expect((await migrateCatalog(db)).categoriesMoved).toBe(0);
    expect(await db.collection("categories").findOne({ slug: "react" })).toMatchObject({
      trackId: webdev,
    });
  });
});
