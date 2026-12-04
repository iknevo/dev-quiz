import "server-only";

import type { Difficulty, QuestionStatus, QuestionType } from "../types/content.constants";
import type { Question, QuestionDoc } from "../types/content.types";
import {
  type ImportRow,
  importFileSchema,
  importRowSchema,
  questionToRow,
  rowToQuestionFields,
} from "../types/import.schema";
import type { QuestionValues } from "../types/question.schema";
import { contentHash } from "../utils/content-hash";
import { TRPCError } from "@trpc/server";
import type { Filter, ObjectId } from "mongodb";
import type { z } from "zod";

import { categoriesCollection, oid, questionsCollection } from "./collections";

export const toQuestion = ({ _id, categoryId, ...rest }: QuestionDoc): Question => ({
  id: _id.toHexString(),
  categoryId: categoryId.toHexString(),
  ...rest,
});

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Question not found" });

const duplicate = () =>
  new TRPCError({ code: "CONFLICT", message: "A question with the same prompt and code exists" });

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------------------------------------------------------------- listing

export type QuestionFilter = {
  categoryId?: string | null;
  /** Only these categories (combined with `categoryId`). */
  categoryIds?: string[] | null;
  status?: QuestionStatus | null;
  difficulty?: Difficulty | null;
  tag?: string | null;
  q?: string | null;
};

function toMongoFilter(filter: QuestionFilter): Filter<QuestionDoc> {
  const where: Filter<QuestionDoc> = {};

  if (filter.categoryIds) {
    const allowed = filter.categoryIds.filter(
      (id) => !filter.categoryId || id === filter.categoryId
    );

    where.categoryId = { $in: allowed.map(oid) };
  } else if (filter.categoryId) where.categoryId = oid(filter.categoryId);
  if (filter.status) where.status = filter.status;
  if (filter.difficulty) where.difficulty = filter.difficulty;
  if (filter.tag) where.tags = filter.tag;

  const q = filter.q?.trim();

  // A regex scan is fine at admin scale (thousands of rows) and matches partial words.
  if (q) where.prompt = { $regex: escapeRegex(q), $options: "i" };

  return where;
}

export async function listQuestions(filter: QuestionFilter & { page: number; pageSize: number }) {
  const where = toMongoFilter(filter);
  const [docs, total] = await Promise.all([
    questionsCollection()
      .find(where)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((filter.page - 1) * filter.pageSize)
      .limit(filter.pageSize)
      .toArray(),
    questionsCollection().countDocuments(where),
  ]);

  return {
    items: docs.map(toQuestion),
    total,
    page: filter.page,
    pageCount: Math.max(1, Math.ceil(total / filter.pageSize)),
  };
}

/** Distinct tags, for the filter dropdown and form suggestions. */
export async function listTags() {
  const tags = await questionsCollection().distinct("tags");

  return tags.sort();
}

export async function getQuestion(id: string) {
  const doc = await questionsCollection().findOne({ _id: oid(id) });

  if (!doc) throw notFound();

  return toQuestion(doc);
}

// ---------------------------------------------------------------- writes

async function assertCategory(categoryId: ObjectId) {
  const exists = await categoriesCollection().countDocuments({ _id: categoryId }, { limit: 1 });

  if (!exists) throw new TRPCError({ code: "BAD_REQUEST", message: "That category doesn't exist" });
}

async function assertUnique(hash: string, exceptId?: ObjectId) {
  const clash = await questionsCollection().findOne(
    { contentHash: hash, ...(exceptId ? { _id: { $ne: exceptId } } : {}) },
    { projection: { _id: 1 } }
  );

  if (clash) throw duplicate();
}

function fieldsFrom(values: QuestionValues) {
  const { categoryId, code, ...rest } = values;

  return {
    ...rest,
    categoryId: oid(categoryId),
    code: code ?? null,
    contentHash: contentHash(values.prompt, code?.source),
  };
}

export async function createQuestion(values: QuestionValues, authorId: string) {
  const fields = fieldsFrom(values);

  await assertCategory(fields.categoryId);
  await assertUnique(fields.contentHash);

  const now = new Date();
  const doc = {
    ...fields,
    stats: { answered: 0, correct: 0 },
    authorId,
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await questionsCollection().insertOne(doc as QuestionDoc);

  return toQuestion({ ...doc, _id: insertedId });
}

export async function updateQuestion(id: string, values: QuestionValues) {
  const fields = fieldsFrom(values);
  const _id = oid(id);

  await assertCategory(fields.categoryId);
  await assertUnique(fields.contentHash, _id);

  const doc = await questionsCollection().findOneAndUpdate(
    { _id },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!doc) throw notFound();

  return toQuestion(doc);
}

export async function setQuestionStatus(ids: string[], status: QuestionStatus) {
  const { modifiedCount } = await questionsCollection().updateMany(
    { _id: { $in: ids.map(oid) } },
    { $set: { status, updatedAt: new Date() } }
  );

  return { updated: modifiedCount };
}

/**
 * Deletes only questions nobody has answered yet: answered ones carry play
 * history, so they should be archived instead.
 */
export async function deleteQuestions(ids: string[]) {
  const { deletedCount } = await questionsCollection().deleteMany({
    _id: { $in: ids.map(oid) },
    "stats.answered": 0,
  });

  return { deleted: deletedCount, kept: ids.length - deletedCount };
}

// ---------------------------------------------------------------- import / export

export type ImportRowStatus = "valid" | "invalid" | "duplicate";

export type ImportPreviewRow = {
  index: number;
  status: ImportRowStatus;
  prompt: string;
  category: string | null;
  type: QuestionType | null;
  difficulty: Difficulty | null;
  errors: string[];
};

export type CheckedRow = ImportPreviewRow & {
  fields?: ReturnType<typeof rowToQuestionFields> & {
    /** null only for the "proposed" scope: the submission's own new category. */
    categoryId: ObjectId | null;
    contentHash: string;
  };
};

/**
 * Which categories an import may target:
 * - `any`: every category (admins).
 * - `published`: only live ones (contributors adding to the bank).
 * - `proposed`: a contributor's new category, not created yet. Every row goes
 *   there and its own `category` is ignored.
 */
export type ImportScope =
  { kind: "any" } | { kind: "published" } | { kind: "proposed"; slug: string };

const issueText = (error: z.ZodError) =>
  error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message));

/** Validate a whole file without writing anything. Throws BAD_REQUEST for a bad envelope. */
export async function checkImport(
  file: unknown,
  scope: ImportScope = { kind: "any" }
): Promise<CheckedRow[]> {
  const envelope = importFileSchema.safeParse(file);

  if (!envelope.success) {
    throw new TRPCError({ code: "BAD_REQUEST", message: issueText(envelope.error).join("; ") });
  }

  const categories =
    scope.kind === "proposed"
      ? []
      : await categoriesCollection()
          .find(scope.kind === "published" ? { isPublished: true } : {}, {
            projection: { _id: 1, slug: 1 },
          })
          .toArray();
  const categoryIds = new Map(categories.map((c) => [c.slug, c._id]));

  const rows: CheckedRow[] = envelope.data.questions.map((raw, index) => {
    const loose = (raw ?? {}) as Record<string, unknown>;
    const base = {
      index,
      prompt: typeof loose.prompt === "string" ? loose.prompt.slice(0, 160) : "",
      category:
        scope.kind === "proposed"
          ? scope.slug
          : ((typeof loose.category === "string" ? loose.category : envelope.data.category) ??
            null),
      type: null,
      difficulty: null,
    };
    const parsed = importRowSchema.safeParse(raw);

    if (!parsed.success) return { ...base, status: "invalid", errors: issueText(parsed.error) };

    const row: ImportRow = parsed.data;
    const fields = rowToQuestionFields(row);
    const hash = contentHash(fields.prompt, fields.code?.source);

    if (scope.kind === "proposed") {
      return {
        ...base,
        type: row.type,
        difficulty: row.difficulty,
        status: "valid",
        errors: [],
        fields: { ...fields, categoryId: null, contentHash: hash },
      };
    }

    const slug = row.category ?? envelope.data.category;
    const categoryId = slug ? categoryIds.get(slug) : undefined;
    const checked = { ...base, type: row.type, difficulty: row.difficulty, category: slug ?? null };

    if (!slug) {
      return {
        ...checked,
        status: "invalid",
        errors: ["No category: set it on the file or the row"],
      };
    }
    if (!categoryId) {
      return {
        ...checked,
        status: "invalid",
        errors: [
          scope.kind === "published"
            ? `Unknown or unpublished category "${slug}"`
            : `Unknown category "${slug}"`,
        ],
      };
    }

    return {
      ...checked,
      status: "valid",
      errors: [],
      fields: { ...fields, categoryId, contentHash: hash },
    };
  });

  const hashes = rows.flatMap((r) => (r.fields ? [r.fields.contentHash] : []));
  const existing = new Set(
    (
      await questionsCollection()
        .find({ contentHash: { $in: hashes } }, { projection: { contentHash: 1 } })
        .toArray()
    ).map((d) => d.contentHash)
  );
  const seen = new Map<string, number>();

  for (const row of rows) {
    if (!row.fields) continue;

    const hash = row.fields.contentHash;
    const firstIndex = seen.get(hash);

    if (existing.has(hash)) {
      row.status = "duplicate";
      row.errors = ["Already in the question bank"];
    } else if (firstIndex !== undefined) {
      row.status = "duplicate";
      row.errors = [`Same as row ${firstIndex + 1} in this file`];
    } else {
      seen.set(hash, row.index);
    }
  }

  return rows;
}

/** The rows and counts an import screen shows, without the parsed fields. */
export function toImportPreview(rows: CheckedRow[]) {
  return {
    rows: rows.map(
      ({ index, status, prompt, category, type, difficulty, errors }): ImportPreviewRow => ({
        index,
        status,
        prompt,
        category,
        type,
        difficulty,
        errors,
      })
    ),
    counts: {
      valid: rows.filter((r) => r.status === "valid").length,
      invalid: rows.filter((r) => r.status === "invalid").length,
      duplicate: rows.filter((r) => r.status === "duplicate").length,
    },
  };
}

export type ImportPreview = ReturnType<typeof toImportPreview>;

export async function previewImport(file: unknown) {
  return toImportPreview(await checkImport(file));
}

/** Re-checks the file on the server and inserts only the valid rows. */
export async function commitImport(file: unknown, options: { publish: boolean; authorId: string }) {
  const rows = await checkImport(file);
  const valid = rows.filter((r) => r.status === "valid" && r.fields);
  const now = new Date();

  if (valid.length > 0) {
    await questionsCollection().insertMany(
      valid.map(
        (r) =>
          ({
            ...r.fields!,
            status: options.publish ? "published" : "draft",
            stats: { answered: 0, correct: 0 },
            authorId: options.authorId,
            createdAt: now,
            updatedAt: now,
          }) as QuestionDoc
      )
    );
  }

  return { inserted: valid.length, skipped: rows.length - valid.length };
}

/** The current filter as a v1 file. The category goes on the file when there is only one. */
export async function exportQuestions(filter: QuestionFilter) {
  const [docs, categories] = await Promise.all([
    questionsCollection().find(toMongoFilter(filter)).sort({ createdAt: 1, _id: 1 }).toArray(),
    categoriesCollection()
      .find({}, { projection: { _id: 1, slug: 1 } })
      .toArray(),
  ]);
  const slugs = new Map(categories.map((c) => [c._id.toHexString(), c.slug]));
  const used = new Set(docs.map((d) => d.categoryId.toHexString()));
  const single = used.size === 1 ? slugs.get([...used][0]) : undefined;

  return {
    version: 1 as const,
    ...(single ? { category: single } : {}),
    questions: docs.map((d) => ({
      ...(single ? {} : { category: slugs.get(d.categoryId.toHexString()) }),
      ...questionToRow(d),
    })),
  };
}
