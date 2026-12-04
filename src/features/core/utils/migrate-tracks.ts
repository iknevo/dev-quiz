import type { TrackValues } from "../types/category.schema";
import type { Db, ObjectId } from "mongodb";

/**
 * The track every category belonged to before tracks existed. Its slug isn't
 * "web": a category already uses that (Web fundamentals), and `?track=web`
 * next to `/play/web` would read as the same thing.
 */
export const DEFAULT_TRACK: TrackValues = {
  name: "Web development",
  slug: "webdev",
  description: "HTML, CSS, JavaScript, React and how the web works.",
  icon: "layout",
  color: "sw-10",
  isPublished: true,
};

/**
 * Give every category a track: create the default track if it's missing, then
 * put each category without a `trackId` in it. Idempotent, and it only adds
 * data, so it's safe to run before deploying the code that needs it. Not
 * server-only on purpose: scripts and tests call it with their own `Db`.
 */
export async function migrateTracks(db: Db) {
  const now = new Date();
  const tracks = db.collection("tracks");
  const last = await tracks.findOne({}, { sort: { order: -1 }, projection: { order: 1 } });

  await tracks.updateOne(
    { slug: DEFAULT_TRACK.slug },
    {
      $setOnInsert: {
        ...DEFAULT_TRACK,
        order: last ? (last.order as number) + 1 : 0,
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  const track = await tracks.findOne<{ _id: ObjectId }>({ slug: DEFAULT_TRACK.slug });
  const { modifiedCount } = await db
    .collection("categories")
    .updateMany({ trackId: { $exists: false } }, { $set: { trackId: track!._id } });

  return { trackId: track!._id, categoriesMoved: modifiedCount };
}
