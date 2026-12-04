import "server-only";

import type { CategoryValues } from "../types/category.schema";
import type { Difficulty, QuestionStatus } from "../types/content.constants";
import type {
  Category,
  CategoryDoc,
  CategoryWithCounts,
  PlayableCategory,
  PlayableCounts,
} from "../types/content.types";
import { TRPCError } from "@trpc/server";
import { MongoServerError } from "mongodb";

import { categoriesCollection, oid, questionsCollection } from "./collections";

export const toCategory = ({ _id, ...rest }: CategoryDoc): Category => ({
  id: _id.toHexString(),
  ...rest,
});

const isDuplicateKey = (error: unknown) =>
  error instanceof MongoServerError && error.code === 11000;

const slugTaken = () =>
  new TRPCError({ code: "CONFLICT", message: "Another category already uses that slug" });

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Category not found" });

/** All categories in display order, with question counts per status. */
export async function listCategories(): Promise<CategoryWithCounts[]> {
  const [docs, grouped] = await Promise.all([
    categoriesCollection().find().sort({ order: 1, name: 1 }).toArray(),
    questionsCollection()
      .aggregate<{ _id: { categoryId: CategoryDoc["_id"]; status: QuestionStatus }; n: number }>([
        { $group: { _id: { categoryId: "$categoryId", status: "$status" }, n: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  return docs.map((doc) => {
    const counts = { draft: 0, published: 0, archived: 0, total: 0 };

    for (const g of grouped) {
      if (!g._id.categoryId.equals(doc._id)) continue;
      counts[g._id.status] += g.n;
      counts.total += g.n;
    }

    return { ...toCategory(doc), counts };
  });
}

/** Published categories in display order: what contributors can add questions to. */
export async function listPublishedCategories(): Promise<Category[]> {
  const docs = await categoriesCollection()
    .find({ isPublished: true })
    .sort({ order: 1, name: 1 })
    .toArray();

  return docs.map(toCategory);
}

export async function getCategoryBySlug(slug: string) {
  return categoriesCollection().findOne({ slug });
}

export async function createCategory(values: CategoryValues) {
  const last = await categoriesCollection().findOne({}, { sort: { order: -1 } });
  const now = new Date();

  try {
    const doc = { ...values, order: (last?.order ?? -1) + 1, createdAt: now, updatedAt: now };
    const { insertedId } = await categoriesCollection().insertOne(doc as CategoryDoc);

    return toCategory({ ...doc, _id: insertedId });
  } catch (error) {
    if (isDuplicateKey(error)) throw slugTaken();
    throw error;
  }
}

export async function updateCategory(id: string, values: CategoryValues) {
  try {
    const doc = await categoriesCollection().findOneAndUpdate(
      { _id: oid(id) },
      { $set: { ...values, updatedAt: new Date() } },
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

/** Swap a category with its neighbour in display order. A no-op at either end. */
export async function moveCategory(id: string, direction: "up" | "down") {
  const all = await categoriesCollection()
    .find({}, { projection: { _id: 1, order: 1 } })
    .sort({ order: 1, name: 1 })
    .toArray();
  const index = all.findIndex((c) => c._id.equals(oid(id)));

  if (index === -1) throw notFound();

  const target = direction === "up" ? index - 1 : index + 1;

  if (target < 0 || target >= all.length) return;

  [all[index], all[target]] = [all[target], all[index]];

  // Renumber everything so legacy gaps or ties can't make a swap a no-op.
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

/** Published categories with their published-question counts, in display order. */
export async function listPlayableCategories(): Promise<PlayableCategory[]> {
  const docs = await categoriesCollection()
    .find({ isPublished: true })
    .sort({ order: 1, name: 1 })
    .toArray();
  const [counts, tags] = await countPublished(docs.map((d) => d._id));

  return docs.map((doc) => ({
    ...toCategory(doc),
    ...toCounts(
      counts.filter((row) => row._id.categoryId.equals(doc._id)),
      tags.filter((row) => row._id.categoryId.equals(doc._id))
    ),
  }));
}

/** Counts across every published category: the mixed quiz's setup. */
export async function getMixedCounts(): Promise<PlayableCounts> {
  const docs = await categoriesCollection()
    .find({ isPublished: true }, { projection: { _id: 1 } })
    .toArray();

  return toCounts(...(await countPublished(docs.map((d) => d._id))));
}

export async function getPlayableCategory(slug: string) {
  const all = await listPlayableCategories();

  return all.find((c) => c.slug === slug) ?? null;
}
