import type { Db, ObjectId } from "mongodb";

/**
 * Categories that moved to another track when the catalog grew past one
 * track. The seed never overwrites a category, so databases seeded before the
 * move still have them in the old track until this runs.
 */
export const CATEGORY_MOVES = [
  { slug: "react", from: "webdev", to: "frontend" },
  { slug: "nextjs", from: "webdev", to: "frontend" },
] as const;

/**
 * The empty, unpublished "Frontend" and "Backend" categories that stood in for
 * whole areas before tracks existed. Those areas are tracks now.
 */
export const RETIRED_PLACEHOLDERS = ["frontend", "backend"] as const;

/**
 * Bring a database seeded with the old one-track catalog in line with the
 * current one. Moves a category only while it's still in its old track (an
 * admin's later choice wins). Deletes a placeholder only while nothing points at
 * it: no questions, attempts or submissions. Idempotent and additive enough to
 * run on every seed. Not server-only: the seed script calls it with its own `Db`.
 */
export async function migrateCatalog(db: Db) {
  const tracks = db.collection("tracks");
  const categories = db.collection("categories");
  const now = new Date();
  let categoriesMoved = 0;

  for (const move of CATEGORY_MOVES) {
    const [from, to] = await Promise.all([
      tracks.findOne<{ _id: ObjectId }>({ slug: move.from }),
      tracks.findOne<{ _id: ObjectId }>({ slug: move.to }),
    ]);

    if (!from || !to) continue;

    const { modifiedCount } = await categories.updateOne(
      { slug: move.slug, trackId: from._id },
      { $set: { trackId: to._id, updatedAt: now } }
    );

    categoriesMoved += modifiedCount;
  }

  const placeholdersDeleted: string[] = [];

  for (const slug of RETIRED_PLACEHOLDERS) {
    const category = await categories.findOne<{ _id: ObjectId }>({ slug });

    if (!category) continue;

    const [questions, attempts, submissions] = await Promise.all([
      db.collection("questions").countDocuments({ categoryId: category._id }, { limit: 1 }),
      db.collection("attempts").countDocuments({ categoryId: category._id }, { limit: 1 }),
      db
        .collection("submissions")
        .countDocuments({ "items.fields.categoryId": category._id }, { limit: 1 }),
    ]);

    if (questions + attempts + submissions > 0) continue;

    await categories.deleteOne({ _id: category._id });
    placeholdersDeleted.push(slug);
  }

  return { categoriesMoved, placeholdersDeleted };
}
