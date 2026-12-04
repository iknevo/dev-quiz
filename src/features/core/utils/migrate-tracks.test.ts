/** The pre-tracks migration, against the in-memory replica set. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DEFAULT_TRACK, migrateTracks } from "./migrate-tracks";
import { startTestDb, stopTestDb } from "@/test/test-db";

let mongo: typeof import("@/lib/db");

beforeAll(async () => {
  ({ mongo } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

describe("migrateTracks", () => {
  it("puts every category without a track in Web development, once", async () => {
    const db = mongo.db;

    await db.collection("tracks").deleteMany({});
    await db.collection("categories").deleteMany({});
    await db.collection("categories").insertMany([
      { slug: "react", name: "React", order: 0 },
      { slug: "css", name: "CSS", order: 1 },
    ]);

    const first = await migrateTracks(db);

    expect(first.categoriesMoved).toBe(2);
    expect(await db.collection("tracks").findOne({ slug: DEFAULT_TRACK.slug })).toMatchObject({
      name: "Web development",
      isPublished: true,
    });
    expect(await db.collection("categories").countDocuments({ trackId: first.trackId })).toBe(2);

    // A second run changes nothing and reuses the same track.
    const second = await migrateTracks(db);

    expect(second).toEqual({ trackId: first.trackId, categoriesMoved: 0 });
    expect(await db.collection("tracks").countDocuments()).toBe(1);
  });
});
