import "server-only";

import type { CategoryValues } from "../types/category.schema";
import type { Difficulty, QuestionStatus } from "../types/content.constants";
import type {
  Category,
  CategoryDoc,
  CategoryWithCounts,
  PlayableCategory,
  PlayableCounts,
  PlayableTrack,
  TrackDoc,
} from "../types/content.types";
import { TRPCError } from "@trpc/server";
import { type Filter, MongoServerError, type ObjectId } from "mongodb";

import { categoriesCollection, oid, questionsCollection, tracksCollection } from "./collections";
import { assertTrack, listPublishedTracks } from "./tracks.service";

export const toCategory = ({ _id, trackId, ...rest }: CategoryDoc): Category => ({
  id: _id.toHexString(),
  trackId: trackId.toHexString(),
  ...rest,
});

/** Track order, then category order: the order players see. */
async function trackOrder(filter: Filter<TrackDoc> = {}) {
  const tracks = await tracksCollection()
    .find(filter, { projection: { _id: 1 } })
    .sort({ order: 1, name: 1 })
    .toArray();

  return new Map(tracks.map((t, i) => [t._id.toHexString(), i]));
}

const byTrackThenOrder = (rank: Map<string, number>) => (a: CategoryDoc, b: CategoryDoc) =>
  (rank.get(a.trackId.toHexString()) ?? Infinity) -
    (rank.get(b.trackId.toHexString()) ?? Infinity) ||
  a.order - b.order ||
  a.name.localeCompare(b.name);

/**
 * The categories players can see: published, in a published track. Every
 * "playable" read goes through here (play screen, mixed quiz, reviews,
 * stats, contributor views). Pass a track to keep only its categories.
 */
export async function playableCategoryDocs(trackId?: ObjectId) {
  const rank = await trackOrder({ isPublished: true, ...(trackId ? { _id: trackId } : {}) });
  const docs = await categoriesCollection()
    .find({ isPublished: true, trackId: { $in: [...rank.keys()].map(oid) } })
    .toArray();

  return docs.sort(byTrackThenOrder(rank));
}

/** A category by slug, if players can see it (it and its track are published). */
export async function getPlayableCategoryDoc(slug: string) {
  const category = await categoriesCollection().findOne({ slug, isPublished: true });

  if (!category) return null;

  const track = await tracksCollection().countDocuments(
    { _id: category.trackId, isPublished: true },
    { limit: 1 }
  );

  return track ? category : null;
}

export async function playableCategoryIds(trackId?: ObjectId) {
  return (await playableCategoryDocs(trackId)).map((c) => c._id);
}

const isDuplicateKey = (error: unknown) =>
  error instanceof MongoServerError && error.code === 11000;

const slugTaken = () =>
  new TRPCError({ code: "CONFLICT", message: "Another category already uses that slug" });

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Category not found" });

/** All categories in display order, with question counts per status. */
export async function listCategories(): Promise<CategoryWithCounts[]> {
  const [docs, grouped] = await Promise.all([
    categoriesCollection().find().toArray(),
    questionsCollection()
      .aggregate<{ _id: { categoryId: CategoryDoc["_id"]; status: QuestionStatus }; n: number }>([
        { $group: { _id: { categoryId: "$categoryId", status: "$status" }, n: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const rank = await trackOrder();

  return docs.sort(byTrackThenOrder(rank)).map((doc) => {
    const counts = { draft: 0, published: 0, archived: 0, total: 0 };

    for (const g of grouped) {
      if (!g._id.categoryId.equals(doc._id)) continue;
      counts[g._id.status] += g.n;
      counts.total += g.n;
    }

    return { ...toCategory(doc), counts };
  });
}

/** Playable categories in display order: what contributors can add questions to. */
export async function listPublishedCategories(): Promise<Category[]> {
  return (await playableCategoryDocs()).map(toCategory);
}

export async function getCategoryBySlug(slug: string) {
  return categoriesCollection().findOne({ slug });
}

/** Order numbers count within a track: a new or moved category goes last in it. */
async function nextOrderIn(trackId: ObjectId) {
  const last = await categoriesCollection().findOne({ trackId }, { sort: { order: -1 } });

  return (last?.order ?? -1) + 1;
}

export async function createCategory(values: CategoryValues) {
  await assertTrack(values.trackId);

  const trackId = oid(values.trackId);
  const now = new Date();

  try {
    const doc = {
      ...values,
      trackId,
      order: await nextOrderIn(trackId),
      createdAt: now,
      updatedAt: now,
    };
    const { insertedId } = await categoriesCollection().insertOne(doc as CategoryDoc);

    return toCategory({ ...doc, _id: insertedId });
  } catch (error) {
    if (isDuplicateKey(error)) throw slugTaken();
    throw error;
  }
}

export async function updateCategory(id: string, values: CategoryValues) {
  await assertTrack(values.trackId);

  const trackId = oid(values.trackId);
  const current = await categoriesCollection().findOne(
    { _id: oid(id) },
    { projection: { trackId: 1 } }
  );

  if (!current) throw notFound();

  const moved = !current.trackId?.equals(trackId);

  try {
    const doc = await categoriesCollection().findOneAndUpdate(
      { _id: oid(id) },
      {
        $set: {
          ...values,
          trackId,
          ...(moved ? { order: await nextOrderIn(trackId) } : {}),
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!doc) throw notFound();

    return toCategory(doc);
  } catch (error) {
    if (isDuplicateKey(error)) throw slugTaken();
    throw error;
  }
}

export async function setCategoryPublished(id: string, isPublished: boolean) {
  const { matchedCount } = await categoriesCollection().updateOne(
    { _id: oid(id) },
    { $set: { isPublished, updatedAt: new Date() } }
  );

  if (matchedCount === 0) throw notFound();
}

/** Swap a category with its neighbour in its track. A no-op at either end. */
export async function moveCategory(id: string, direction: "up" | "down") {
  const category = await categoriesCollection().findOne(
    { _id: oid(id) },
    { projection: { trackId: 1 } }
  );

  if (!category) throw notFound();

  const all = await categoriesCollection()
    .find({ trackId: category.trackId }, { projection: { _id: 1, order: 1 } })
    .sort({ order: 1, name: 1 })
    .toArray();
  const index = all.findIndex((c) => c._id.equals(oid(id)));

  if (index === -1) throw notFound();

  const target = direction === "up" ? index - 1 : index + 1;

  if (target < 0 || target >= all.length) return;

  [all[index], all[target]] = [all[target], all[index]];

  // Renumber the track so legacy gaps or ties can't make a swap a no-op.
  await categoriesCollection().bulkWrite(
    all.map((c, order) => ({ updateOne: { filter: { _id: c._id }, update: { $set: { order } } } }))
  );
}

/** Refused while the category still holds questions: archive or move them first. */
export async function deleteCategory(id: string) {
  const count = await questionsCollection().countDocuments({ categoryId: oid(id) }, { limit: 1 });

  if (count > 0) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "This category still has questions. Delete or move them first.",
    });
  }

  const { deletedCount } = await categoriesCollection().deleteOne({ _id: oid(id) });

  if (deletedCount === 0) throw notFound();
}

type CountRow = { _id: { categoryId: CategoryDoc["_id"]; difficulty: Difficulty }; n: number };
type TagRow = { _id: { categoryId: CategoryDoc["_id"]; tag: string }; n: number };

/** Published questions in these categories, counted per category × difficulty and × tag. */
async function countPublished(categoryIds: CategoryDoc["_id"][]) {
  const match = { $match: { status: "published", categoryId: { $in: categoryIds } } };

  return Promise.all([
    questionsCollection()
      .aggregate<CountRow>([
        match,
        {
          $group: { _id: { categoryId: "$categoryId", difficulty: "$difficulty" }, n: { $sum: 1 } },
        },
      ])
      .toArray(),
    questionsCollection()
      .aggregate<TagRow>([
        match,
        { $unwind: "$tags" },
        { $group: { _id: { categoryId: "$categoryId", tag: "$tags" }, n: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
}

function toCounts(counts: CountRow[], tags: TagRow[]): PlayableCounts {
  const byDifficulty = { easy: 0, medium: 0, hard: 0 };
  const byTag = new Map<string, number>();

  for (const row of counts) byDifficulty[row._id.difficulty] += row.n;
  for (const row of tags) byTag.set(row._id.tag, (byTag.get(row._id.tag) ?? 0) + row.n);

  return {
    byDifficulty,
    questionCount: byDifficulty.easy + byDifficulty.medium + byDifficulty.hard,
    tags: [...byTag]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)),
  };
}

/** Playable categories with their published-question counts, in display order. */
export async function listPlayableCategories(trackId?: ObjectId): Promise<PlayableCategory[]> {
  const docs = await playableCategoryDocs(trackId);
  const [counts, tags] = await countPublished(docs.map((d) => d._id));

  return docs.map((doc) => ({
    ...toCategory(doc),
    ...toCounts(
      counts.filter((row) => row._id.categoryId.equals(doc._id)),
      tags.filter((row) => row._id.categoryId.equals(doc._id))
    ),
  }));
}

/** Counts across one track's playable categories: its mixed quiz's setup. */
export async function getMixedCounts(trackId: ObjectId): Promise<PlayableCounts> {
  return toCounts(...(await countPublished(await playableCategoryIds(trackId))));
}

/** The play screen: published tracks with their playable categories. Empty tracks are left out. */
export async function listPlayableTracks(): Promise<PlayableTrack[]> {
  const [tracks, categories] = await Promise.all([listPublishedTracks(), listPlayableCategories()]);

  return tracks
    .map((track) => ({ ...track, categories: categories.filter((c) => c.trackId === track.id) }))
    .filter((track) => track.categories.length > 0);
}

export async function getPlayableCategory(slug: string) {
  const all = await listPlayableCategories();

  return all.find((c) => c.slug === slug) ?? null;
}
