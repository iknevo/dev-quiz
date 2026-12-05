import "server-only";

import { MAX_IMPORT_ROWS } from "../types/content.constants";
import type { CategoryDoc, QuestionDoc } from "../types/content.types";
import type { ProposalValues } from "../types/question.schema";
import {
  type ApplyDecisionsInput,
  type Decision,
  type ItemStatus,
  type ProposedCategoryValues,
  type ProposedFieldsDoc,
  type ReviewDetail,
  type ReviewItem,
  type SubmissionCounts,
  type SubmissionDetail,
  type SubmissionDoc,
  type SubmissionItem,
  type SubmissionItemDoc,
  type SubmissionKind,
  type SubmissionStatus,
  type SubmissionSummary,
  applyDecisionsSchema,
} from "../types/submission.types";
import { contentHash } from "../utils/content-hash";
import { TRPCError } from "@trpc/server";
import { type ClientSession, type Filter, ObjectId } from "mongodb";

import { mongoClient } from "@/lib/db";

import {
  categoriesCollection,
  oid,
  questionsCollection,
  submissionsCollection,
  tracksCollection,
  usersCollection,
} from "./collections";
import { checkImport, toImportPreview, toQuestion } from "./questions.service";
import { assertTrack } from "./tracks.service";

export const SUBMISSIONS_PAGE_SIZE = 20;

/** Statuses where an item still waits for someone: an open edit blocks a second one. */
const OPEN_ITEM: ItemStatus[] = ["pending", "changes_requested"];

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Submission not found" });
const itemNotFound = () => new TRPCError({ code: "NOT_FOUND", message: "Item not found" });
const badRequest = (message: string) => new TRPCError({ code: "BAD_REQUEST", message });
const conflict = (message: string) => new TRPCError({ code: "CONFLICT", message });
const changedMeanwhile = () =>
  conflict("This submission changed in the meantime. Reload and try again.");
const duplicate = () => conflict("A question with the same prompt and code is already in the bank");

// ---------------------------------------------------------------- mapping

function toFieldsDoc(values: ProposalValues): ProposedFieldsDoc {
  return {
    categoryId: values.categoryId ? oid(values.categoryId) : null,
    type: values.type,
    prompt: values.prompt,
    code: values.code ?? null,
    options: values.options,
    correctOptionIds: values.correctOptionIds,
    explanation: values.explanation,
    difficulty: values.difficulty,
    tags: values.tags,
    references: values.references,
  };
}

const hashOf = (fields: Pick<ProposedFieldsDoc, "prompt" | "code">) =>
  contentHash(fields.prompt, fields.code?.source);

function fieldsOfQuestion(q: QuestionDoc) {
  return {
    categoryId: q.categoryId,
    type: q.type,
    prompt: q.prompt,
    code: q.code,
    options: q.options,
    correctOptionIds: q.correctOptionIds,
    explanation: q.explanation,
    difficulty: q.difficulty,
    tags: q.tags,
    references: q.references ?? [],
  };
}

/** Field-by-field equality, ignoring key order. Good enough for plain JSON values. */
const sameFields = (a: ProposedFieldsDoc, b: ProposedFieldsDoc) =>
  JSON.stringify(normalized(a)) === JSON.stringify(normalized(b));

const normalized = (f: ProposedFieldsDoc) => ({
  ...f,
  categoryId: f.categoryId?.toHexString() ?? null,
  code: f.code ? { lang: f.code.lang, source: f.code.source } : null,
  options: f.options.map((o) => ({ id: o.id, text: o.text })),
  correctOptionIds: [...f.correctOptionIds].sort(),
  references: f.references.map((r) => ({ title: r.title, url: r.url })),
});

/** The texts of the correct options: ids may be renumbered, the answer is what matters. */
const answerKey = (f: Pick<ProposedFieldsDoc, "type" | "options" | "correctOptionIds">) =>
  JSON.stringify([
    f.type,
    f.options
      .filter((o) => f.correctOptionIds.includes(o.id))
      .map((o) => o.text.trim().toLowerCase())
      .sort(),
  ]);

function newItem(fields: ProposedFieldsDoc, edit?: { target: QuestionDoc }): SubmissionItemDoc {
  return {
    id: new ObjectId(),
    kind: edit ? "edit" : "new",
    targetId: edit?.target._id ?? null,
    base: edit ? { ...fieldsOfQuestion(edit.target), updatedAt: edit.target.updatedAt } : null,
    fields,
    contentHash: hashOf(fields),
    status: "pending",
    note: null,
    reviewedBy: null,
    reviewedAt: null,
    version: 0,
    resultId: null,
  };
}

/** The batch status, from its category and items. Drafts stay drafts until submitted. */
function deriveStatus(doc: Pick<SubmissionDoc, "status" | "category" | "items">): SubmissionStatus {
  if (doc.status === "draft") return "draft";

  const statuses = [
    ...(doc.category ? [doc.category.status] : []),
    ...doc.items.map((i) => i.status),
  ];

  if (statuses.includes("pending")) return "pending";
  if (statuses.includes("changes_requested")) return "changes_requested";
  if (statuses.length > 0 && statuses.every((s) => s === "declined")) return "declined";

  return "approved";
}

function countsOf(doc: SubmissionDoc): SubmissionCounts {
  const counts = {
    pending: 0,
    changes_requested: 0,
    approved: 0,
    declined: 0,
    total: doc.items.length,
  };

  for (const item of doc.items) counts[item.status] += 1;

  return counts;
}

const clip = (text: string, max = 90) => {
  const line = text.replace(/\s+/g, " ").trim();

  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
};

function labelOf(doc: SubmissionDoc) {
  const n = doc.items.length;
  const questions = `${n} question${n === 1 ? "" : "s"}`;

  switch (doc.kind) {
    case "category":
      return `New category “${doc.category?.fields.name ?? "?"}” · ${questions}`;
    case "import":
      return `Import · ${questions}`;
    case "edit":
      return `Edit: ${clip(doc.items[0]?.base?.prompt ?? doc.items[0]?.fields.prompt ?? "")}`;
    default:
      return clip(doc.items[0]?.fields.prompt ?? "");
  }
}

function toSummary(doc: SubmissionDoc, authorName?: string | null): SubmissionSummary {
  return {
    id: doc._id.toHexString(),
    kind: doc.kind,
    status: doc.status,
    label: labelOf(doc),
    author:
      authorName === undefined ? null : { id: doc.authorId, name: authorName ?? "Deleted user" },
    counts: countsOf(doc),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    submittedAt: doc.submittedAt,
  };
}

const fieldsOut = <T extends { categoryId: ObjectId | null }>(f: T) => ({
  ...f,
  categoryId: f.categoryId?.toHexString() ?? null,
});

function toItem(item: SubmissionItemDoc): SubmissionItem {
  return {
    id: item.id.toHexString(),
    kind: item.kind,
    targetId: item.targetId?.toHexString() ?? null,
    base: item.base ? { ...item.base, categoryId: item.base.categoryId.toHexString() } : null,
    fields: fieldsOut(item.fields),
    status: item.status,
    note: item.note,
    reviewedAt: item.reviewedAt,
    version: item.version,
    resultId: item.resultId?.toHexString() ?? null,
    editedByAdmin: Boolean(item.editedBy),
  };
}

async function categoryNamesFor(doc: SubmissionDoc) {
  const ids = new Map<string, ObjectId>();

  for (const item of doc.items) {
    for (const id of [item.fields.categoryId, item.base?.categoryId]) {
      if (id) ids.set(id.toHexString(), id);
    }
  }

  const docs = await categoriesCollection()
    .find({ _id: { $in: [...ids.values()] } }, { projection: { name: 1 } })
    .toArray();

  return Object.fromEntries(docs.map((c) => [c._id.toHexString(), c.name]));
}

async function toDetail(doc: SubmissionDoc, authorName?: string | null): Promise<SubmissionDetail> {
  return {
    ...toSummary(doc, authorName),
    category: doc.category
      ? {
          fields: doc.category.fields,
          trackName: await trackNameOf(doc.category.fields.trackId),
          status: doc.category.status,
          note: doc.category.note,
          reviewedAt: doc.category.reviewedAt,
          version: doc.category.version,
          createdId: doc.category.createdId?.toHexString() ?? null,
        }
      : null,
    items: doc.items.map(toItem),
    history: doc.history,
    categoryNames: await categoryNamesFor(doc),
  };
}

async function trackNameOf(trackId: string | undefined) {
  if (!trackId || !ObjectId.isValid(trackId)) return null;

  const track = await tracksCollection().findOne(
    { _id: new ObjectId(trackId) },
    { projection: { name: 1 } }
  );

  return track?.name ?? null;
}

async function authorNames(ids: string[]) {
  const valid = [...new Set(ids)].filter(ObjectId.isValid);
  const users = await usersCollection()
    .find({ _id: { $in: valid.map((id) => new ObjectId(id)) } }, { projection: { name: 1 } })
    .toArray();

  return new Map(users.map((u) => [u._id.toHexString(), u.name]));
}

// ---------------------------------------------------------------- checks

const isPublishedCategory = async (id: ObjectId) =>
  (await categoriesCollection().countDocuments({ _id: id, isPublished: true }, { limit: 1 })) > 0;

async function assertPublishedCategory(id: ObjectId | null) {
  if (!id) throw badRequest("Pick a category");
  if (!(await isPublishedCategory(id))) throw badRequest("Pick a published category");
}

async function assertNotInBank(hash: string, exceptId?: ObjectId | null) {
  const clash = await questionsCollection().findOne(
    { contentHash: hash, ...(exceptId ? { _id: { $ne: exceptId } } : {}) },
    { projection: { _id: 1 } }
  );

  if (clash) throw duplicate();
}

async function assertSlugFree(slug: string, exceptSubmission?: ObjectId) {
  const [category, proposed] = await Promise.all([
    categoriesCollection().countDocuments({ slug }, { limit: 1 }),
    submissionsCollection().countDocuments(
      {
        kind: "category",
        // Drafts are private and may be abandoned: they don't hold a slug until submitted.
        status: { $ne: "draft" },
        "category.fields.slug": slug,
        // A live category holds its slug in `categories`; a declined one holds nothing.
        "category.status": { $in: OPEN_ITEM },
        ...(exceptSubmission ? { _id: { $ne: exceptSubmission } } : {}),
      },
      { limit: 1 }
    ),
  ]);

  if (category) throw conflict("Another category already uses that slug");
  if (proposed) throw conflict("Someone already proposed a category with that slug");
}

async function findMine(authorId: string, id: string) {
  const doc = await submissionsCollection().findOne({ _id: oid(id), authorId });

  if (!doc) throw notFound();

  return doc;
}

function findItem(doc: SubmissionDoc, itemId: string) {
  const item = doc.items.find((i) => i.id.equals(oid(itemId)));

  if (!item) throw itemNotFound();

  return item;
}

/**
 * Writes the whole document back if nobody changed it since it was read
 * (`updatedAt` acts as the version), re-deriving the status first.
 */
async function save(doc: SubmissionDoc, readAt: Date, session?: ClientSession) {
  doc.status = deriveStatus(doc);
  doc.updatedAt = new Date();

  const { matchedCount } = await submissionsCollection().replaceOne(
    { _id: doc._id, updatedAt: readAt },
    doc,
    { session }
  );

  if (matchedCount === 0) throw changedMeanwhile();
}

async function insert(
  authorId: string,
  kind: SubmissionKind,
  items: SubmissionItemDoc[],
  category: SubmissionDoc["category"] = null
) {
  const now = new Date();
  const draft = kind === "category";
  const doc: SubmissionDoc = {
    _id: new ObjectId(),
    authorId,
    kind,
    status: draft ? "draft" : "pending",
    category,
    items,
    history: draft ? [] : [{ at: now, by: authorId, action: "submitted", summary: "Submitted" }],
    createdAt: now,
    updatedAt: now,
    submittedAt: draft ? null : now,
    reviewedAt: null,
  };

  await submissionsCollection().insertOne(doc);

  return { id: doc._id.toHexString() };
}

// ---------------------------------------------------------------- contributor: create

/** One new question for a published category. */
export async function submitQuestion(authorId: string, values: ProposalValues) {
  const fields = toFieldsDoc(values);

  await assertPublishedCategory(fields.categoryId);
  await assertNotInBank(hashOf(fields));

  return insert(authorId, "question", [newItem(fields)]);
}

/** The contributor's own open edit of a question, if any: there's at most one. */
export async function openEditFor(authorId: string, questionId: string) {
  const doc = await submissionsCollection().findOne(
    {
      authorId,
      items: { $elemMatch: { targetId: oid(questionId), status: { $in: OPEN_ITEM } } },
    },
    { projection: { _id: 1 } }
  );

  return doc ? doc._id.toHexString() : null;
}

/** An edit to a published question. The live question stays untouched until it's approved. */
export async function proposeEdit(authorId: string, questionId: string, values: ProposalValues) {
  const target = await questionsCollection().findOne({ _id: oid(questionId), status: "published" });

  if (!target || !(await isPublishedCategory(target.categoryId))) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });
  }
  if (await openEditFor(authorId, questionId)) {
    throw conflict("You already have an open edit for this question. Change that one instead.");
  }

  const fields = toFieldsDoc(values);

  await assertPublishedCategory(fields.categoryId);
  if (sameFields(fields, fieldsOfQuestion(target))) throw badRequest("Nothing changed yet");
  await assertNotInBank(hashOf(fields), target._id);

  return insert(authorId, "edit", [newItem(fields, { target })]);
}

/** Checks a v1 file against published categories, like the admin preview. */
export async function previewContributorImport(file: unknown) {
  return toImportPreview(await checkImport(file, { kind: "published" }));
}

/** The valid rows of a v1 file, as one batch. Invalid and duplicate rows are skipped. */
export async function submitImport(authorId: string, file: unknown) {
  const rows = await checkImport(file, { kind: "published" });
  const valid = rows.filter((r) => r.status === "valid" && r.fields);

  if (valid.length === 0) throw badRequest("No valid questions to submit");

  const { id } = await insert(
    authorId,
    "import",
    valid.map(({ fields }) => {
      const { contentHash: _hash, ...rest } = fields!;

      return newItem({ ...rest, references: rest.references ?? [] });
    })
  );

  return { id, submitted: valid.length, skipped: rows.length - valid.length };
}

// ---------------------------------------------------------------- contributor: proposed category

/** Starts a draft: a proposed category that questions are added to before it's submitted. */
export async function createCategoryDraft(authorId: string, values: ProposedCategoryValues) {
  await assertTrack(values.trackId, { published: true });
  await assertSlugFree(values.slug);

  return insert(authorId, "category", [], {
    fields: values,
    status: "pending",
    note: null,
    reviewedBy: null,
    reviewedAt: null,
    version: 0,
    createdId: null,
  });
}

/** What one review can decide on at once (`applyDecisionsSchema`), and a sane document size. */
const MAX_SUBMISSION_ITEMS = MAX_IMPORT_ROWS;

function assertRoomFor(doc: SubmissionDoc, adding: number) {
  if (doc.items.length + adding > MAX_SUBMISSION_ITEMS) {
    throw badRequest(
      `A submission holds at most ${MAX_SUBMISSION_ITEMS} questions (this one has ${doc.items.length}). Submit it and propose the rest separately.`
    );
  }
}

async function findDraft(authorId: string, id: string) {
  const doc = await findMine(authorId, id);

  if (doc.status !== "draft") throw badRequest("This category was already submitted");

  return doc;
}

/** Adds a question to a draft category. */
export async function addDraftItem(authorId: string, id: string, values: ProposalValues) {
  const doc = await findDraft(authorId, id);
  const readAt = doc.updatedAt;

  assertRoomFor(doc, 1);

  const fields = { ...toFieldsDoc(values), categoryId: null };
  const hash = hashOf(fields);

  await assertNotInBank(hash);
  if (doc.items.some((i) => i.contentHash === hash)) {
    throw conflict("This category already has a question with the same prompt and code");
  }

  const item = newItem(fields);

  doc.items.push(item);
  await save(doc, readAt);

  return { itemId: item.id.toHexString() };
}

export async function previewDraftImport(authorId: string, id: string, file: unknown) {
  const doc = await findDraft(authorId, id);

  return toImportPreview(await draftRows(doc, file));
}

/** A file checked for a draft: every row goes to the proposed category; rows already in the draft are duplicates. */
async function draftRows(doc: SubmissionDoc, file: unknown) {
  const rows = await checkImport(file, { kind: "proposed", slug: doc.category!.fields.slug });
  const inDraft = new Set(doc.items.map((i) => i.contentHash));

  for (const row of rows) {
    if (row.status === "valid" && row.fields && inDraft.has(row.fields.contentHash)) {
      row.status = "duplicate";
      row.errors = ["Already in this category"];
    }
  }

  return rows;
}

export async function importIntoDraft(authorId: string, id: string, file: unknown) {
  const doc = await findDraft(authorId, id);
  const readAt = doc.updatedAt;
  const rows = await draftRows(doc, file);
  const valid = rows.filter((r) => r.status === "valid" && r.fields);

  if (valid.length === 0) throw badRequest("No valid questions to add");
  assertRoomFor(doc, valid.length);

  for (const { fields } of valid) {
    const { contentHash: _hash, ...rest } = fields!;

    doc.items.push(newItem({ ...rest, categoryId: null, references: rest.references ?? [] }));
  }
  await save(doc, readAt);

  return { added: valid.length, skipped: rows.length - valid.length };
}

/** Sends a draft category and its questions for review. */
export async function submitDraft(authorId: string, id: string) {
  const doc = await findDraft(authorId, id);
  const readAt = doc.updatedAt;

  if (doc.items.length === 0) throw badRequest("Add at least one question first");
  // Drafts don't reserve slugs, so someone may have taken this one meanwhile.
  await assertSlugFree(doc.category!.fields.slug, doc._id);

  const now = new Date();

  doc.status = "pending";
  doc.submittedAt = now;
  doc.history.push({ at: now, by: authorId, action: "submitted", summary: "Submitted" });
  await save(doc, readAt);

  return { id };
}

/** Changes a proposed category: while drafting, while pending, or after an admin asked for changes. */
export async function reviseCategory(authorId: string, id: string, values: ProposedCategoryValues) {
  const doc = await findMine(authorId, id);
  const readAt = doc.updatedAt;
  const category = doc.category;

  if (!category) throw notFound();
  if (category.status === "approved") throw badRequest("This category is already live");
  if (category.status === "declined") throw badRequest("This category was declined");
  await assertTrack(values.trackId, { published: true });
  if (values.slug !== category.fields.slug) await assertSlugFree(values.slug, doc._id);

  const wasSentBack = category.status === "changes_requested";

  category.fields = values;
  category.status = "pending";
  category.version += 1;
  if (wasSentBack) {
    doc.history.push({
      at: new Date(),
      by: authorId,
      action: "revised",
      summary: "Revised the category",
    });
  }
  await save(doc, readAt);

  return { id };
}

// ---------------------------------------------------------------- contributor: revise, withdraw, delete

/**
 * Changes one item before it's approved. An item the admin sent back goes
 * back to pending; the version bump stops an admin approving text they
 * haven't seen.
 */
export async function reviseItem(
  authorId: string,
  id: string,
  itemId: string,
  values: ProposalValues
) {
  const doc = await findMine(authorId, id);
  const readAt = doc.updatedAt;
  const item = findItem(doc, itemId);

  if (item.status === "approved") throw badRequest("This question is already approved");
  if (item.status === "declined") throw badRequest("This question was declined");

  const inProposedCategory = item.fields.categoryId === null;
  const fields = toFieldsDoc(values);

  if (inProposedCategory) fields.categoryId = null;
  else await assertPublishedCategory(fields.categoryId);

  if (item.base) {
    const { updatedAt: _readAt, ...base } = item.base;

    if (sameFields(fields, base)) throw badRequest("Nothing changed yet");
  }

  const hash = hashOf(fields);

  await assertNotInBank(hash, item.targetId);
  if (doc.items.some((i) => i !== item && i.contentHash === hash)) {
    throw conflict("Another question in this submission has the same prompt and code");
  }

  const wasSentBack = item.status === "changes_requested";

  item.fields = fields;
  item.contentHash = hash;
  item.status = "pending";
  item.version += 1;
  if (wasSentBack) {
    doc.history.push({
      at: new Date(),
      by: authorId,
      action: "revised",
      summary: `Revised question ${doc.items.indexOf(item) + 1}`,
    });
  }
  await save(doc, readAt);

  return { id };
}

/** Drops one item that isn't approved. A batch left with nothing to review is deleted. */
export async function withdrawItem(authorId: string, id: string, itemId: string) {
  const doc = await findMine(authorId, id);
  const readAt = doc.updatedAt;
  const item = findItem(doc, itemId);

  if (item.status === "approved") throw badRequest("Approved questions can't be withdrawn");

  doc.items = doc.items.filter((i) => i !== item);

  const empty = doc.items.length === 0 && doc.status !== "draft" && !doc.category;

  if (empty) {
    const { deletedCount } = await submissionsCollection().deleteOne({
      _id: doc._id,
      updatedAt: readAt,
    });

    if (deletedCount === 0) throw changedMeanwhile();

    return { deleted: true };
  }
  // A proposed category under review needs a question; once it's decided, it doesn't.
  if (
    doc.status !== "draft" &&
    doc.category &&
    OPEN_ITEM.includes(doc.category.status) &&
    doc.items.length === 0
  ) {
    throw badRequest(
      "A proposed category needs at least one question. Delete the whole submission instead."
    );
  }
  await save(doc, readAt);

  return { deleted: false };
}

/** Deletes a whole submission, as long as none of it went live. */
export async function deleteSubmission(authorId: string, id: string) {
  const doc = await findMine(authorId, id);

  if (doc.category?.status === "approved" || doc.items.some((i) => i.status === "approved")) {
    throw badRequest("Part of this submission is already live, so it stays as a record");
  }

  // Guarded like save(): an approval that lands in between keeps the record.
  const { deletedCount } = await submissionsCollection().deleteOne({
    _id: doc._id,
    updatedAt: doc.updatedAt,
  });

  if (deletedCount === 0) throw changedMeanwhile();
}

// ---------------------------------------------------------------- contributor: read

export async function listMySubmissions(
  authorId: string,
  { status, page }: { status?: SubmissionStatus | null; page: number }
) {
  const where: Filter<SubmissionDoc> = { authorId, ...(status ? { status } : {}) };
  const [docs, total] = await Promise.all([
    submissionsCollection()
      .find(where)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * SUBMISSIONS_PAGE_SIZE)
      .limit(SUBMISSIONS_PAGE_SIZE)
      .toArray(),
    submissionsCollection().countDocuments(where),
  ]);

  return {
    items: docs.map((d) => toSummary(d)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / SUBMISSIONS_PAGE_SIZE)),
  };
}

/** How many of the contributor's submissions wait on them (sent back) or are drafts. */
export async function countMyOpen(authorId: string) {
  const [changesRequested, drafts] = await Promise.all([
    submissionsCollection().countDocuments({ authorId, status: "changes_requested" }),
    submissionsCollection().countDocuments({ authorId, status: "draft" }),
  ]);

  return { changesRequested, drafts };
}

export async function getMySubmission(authorId: string, id: string) {
  return toDetail(await findMine(authorId, id));
}

// ---------------------------------------------------------------- admin: queue

/** Submitted batches. Pending ones oldest first (a queue); the rest most recent first. */
export async function listQueue({
  status,
  page,
}: {
  status: Exclude<SubmissionStatus, "draft">;
  page: number;
}) {
  const where: Filter<SubmissionDoc> = { status };
  const [docs, total] = await Promise.all([
    submissionsCollection()
      .find(where)
      .sort(status === "pending" ? { submittedAt: 1, _id: 1 } : { updatedAt: -1, _id: -1 })
      .skip((page - 1) * SUBMISSIONS_PAGE_SIZE)
      .limit(SUBMISSIONS_PAGE_SIZE)
      .toArray(),
    submissionsCollection().countDocuments(where),
  ]);
  const names = await authorNames(docs.map((d) => d.authorId));

  return {
    items: docs.map((d) => toSummary(d, names.get(d.authorId) ?? null)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / SUBMISSIONS_PAGE_SIZE)),
  };
}

export async function countPendingSubmissions() {
  return submissionsCollection().countDocuments({ status: "pending" });
}

/** Open proposed edits of one question, for the admin's edit page. */
export async function openEditsOf(questionId: string) {
  const docs = await submissionsCollection()
    .find(
      { items: { $elemMatch: { targetId: oid(questionId), status: { $in: OPEN_ITEM } } } },
      { projection: { _id: 1 } }
    )
    .sort({ submittedAt: 1 })
    .toArray();

  return docs.map((d) => d._id.toHexString());
}

/** A submitted batch with what an admin needs to judge each item. Drafts aren't visible. */
export async function getForReview(id: string): Promise<ReviewDetail> {
  const doc = await submissionsCollection().findOne({ _id: oid(id), status: { $ne: "draft" } });

  if (!doc) throw notFound();

  const targetIds = doc.items.flatMap((i) => (i.targetId ? [i.targetId] : []));
  const hashes = doc.items.map((i) => i.contentHash);
  const [targets, bankClashes, pendingClashes, slugTaken, names] = await Promise.all([
    questionsCollection()
      .find({ _id: { $in: targetIds } })
      .toArray(),
    questionsCollection()
      .find({ contentHash: { $in: hashes } }, { projection: { _id: 1, contentHash: 1 } })
      .toArray(),
    submissionsCollection()
      .aggregate<{ hash: string; targetId: ObjectId | null }>([
        {
          $match: {
            _id: { $ne: doc._id },
            status: { $ne: "draft" },
            "items.contentHash": { $in: hashes },
          },
        },
        { $unwind: "$items" },
        { $match: { "items.contentHash": { $in: hashes }, "items.status": { $in: OPEN_ITEM } } },
        { $project: { _id: 0, hash: "$items.contentHash", targetId: "$items.targetId" } },
      ])
      .toArray(),
    doc.category && OPEN_ITEM.includes(doc.category.status)
      ? categoriesCollection().countDocuments({ slug: doc.category.fields.slug }, { limit: 1 })
      : Promise.resolve(0),
    authorNames([doc.authorId]),
  ]);
  const targetById = new Map(targets.map((t) => [t._id.toHexString(), t]));
  // Another open proposal with the same prompt and code, unless it edits the same
  // question: two edits of one question share its prompt without duplicating it.
  const pendingDuplicate = (item: SubmissionItemDoc) =>
    pendingClashes.some(
      (c) =>
        c.hash === item.contentHash &&
        !(item.targetId && c.targetId && item.targetId.equals(c.targetId))
    );
  const detail = await toDetail(doc, names.get(doc.authorId) ?? null);

  const items = doc.items.map((item, index): ReviewItem => {
    const live = item.targetId ? targetById.get(item.targetId.toHexString()) : undefined;
    const inBank = bankClashes.some(
      (q) => q.contentHash === item.contentHash && !q._id.equals(item.targetId ?? undefined)
    );

    return {
      ...detail.items[index],
      live: live ? toQuestion(live) : null,
      targetMissing: item.kind === "edit" && !live,
      changedSince:
        live && item.base && live.updatedAt.getTime() !== item.base.updatedAt.getTime()
          ? live.updatedAt
          : null,
      answerKeyChanged: item.base ? answerKey(item.base) !== answerKey(item.fields) : false,
      duplicate:
        item.status === "approved" || item.status === "declined"
          ? null
          : inBank
            ? "bank"
            : pendingDuplicate(item)
              ? "pending"
              : null,
    };
  });

  // A live question may have moved to a category neither side of the diff mentions.
  const unnamed = targets
    .map((t) => t.categoryId)
    .filter((c) => !(c.toHexString() in detail.categoryNames));

  if (unnamed.length) {
    const extra = await categoriesCollection()
      .find({ _id: { $in: unnamed } }, { projection: { name: 1 } })
      .toArray();

    for (const c of extra) detail.categoryNames[c._id.toHexString()] = c.name;
  }

  return { ...detail, items, slugTaken: slugTaken > 0 };
}

// ---------------------------------------------------------------- admin: decide

const CATEGORY_OUTCOME = {
  approve: "approved",
  changes: "changes_requested",
  decline: "declined",
} as const satisfies Record<Decision, ItemStatus>;

const CATEGORY_SUMMARY: Record<Decision, string> = {
  approve: "approved",
  changes: "sent back",
  decline: "declined",
};

/**
 * Applies an admin's decisions on one batch in a single transaction: the
 * category (if approved) is created first, then approved new questions are
 * inserted as published and approved edits overwrite their live question
 * (keeping its status, stats and author). Any item that can't go live fails
 * the whole call with a message per item, and nothing is written. Declined
 * items (and a declined category, with its questions that aren't live) are
 * closed for good, with the admin's reason as their note.
 */
export async function applyDecisions(adminId: string, raw: ApplyDecisionsInput) {
  const input = applyDecisionsSchema.parse(raw);

  return mongoClient.withSession((session) =>
    session.withTransaction(async () => {
      const doc = await submissionsCollection().findOne(
        { _id: oid(input.id), status: { $ne: "draft" } },
        { session }
      );

      if (!doc) throw notFound();

      const readAt = doc.updatedAt;
      const now = new Date();
      const review = { reviewedBy: adminId, reviewedAt: now };
      const problems: string[] = [];
      const position = new Map(doc.items.map((item, i) => [item.id.toHexString(), i + 1]));

      // Stale or repeated decisions: the contributor revised the item, or another admin got there first.
      for (const decision of input.items) {
        const item = findItem(doc, decision.itemId);

        if (item.status !== "pending" || item.version !== decision.version) {
          throw conflict(
            `Question ${position.get(decision.itemId)} changed since you opened it. Reload to see the latest.`
          );
        }
      }

      const category = doc.category;

      if (input.category) {
        if (
          !category ||
          category.status !== "pending" ||
          category.version !== input.category.version
        ) {
          throw conflict("The category changed since you opened it. Reload to see the latest.");
        }
      }

      // The admin's own version replaces the proposal before anything is checked.
      for (const decision of input.items) {
        if (!decision.fields) continue;

        const item = findItem(doc, decision.itemId);
        const fields = toFieldsDoc(decision.fields);

        // A question in the proposed category stays there; any other keeps a real category.
        if (item.fields.categoryId === null) fields.categoryId = null;
        else if (!fields.categoryId) {
          throw badRequest(`Question ${position.get(decision.itemId)}: pick a category`);
        }

        item.fields = fields;
        item.contentHash = hashOf(fields);
        item.editedBy = adminId;
      }

      const categoryApproved =
        category?.status === "approved" || input.category?.decision === "approve";
      const categoryDeclined = input.category?.decision === "decline";
      const approving = input.items.filter((d) => d.decision === "approve");

      for (const decision of input.items) {
        const item = findItem(doc, decision.itemId);
        const label = `Question ${position.get(decision.itemId)}`;

        if (item.fields.categoryId !== null || decision.decision === "decline") continue;
        if (categoryDeclined) {
          problems.push(`${label}: its category is declined, so decline it too`);
        } else if (decision.decision === "approve" && !categoryApproved) {
          problems.push(`${label}: approve its category first, or send both back`);
        }
      }
      if (problems.length) throw badRequest(problems.join(" · "));

      // 1. The category.
      if (category && input.category) {
        Object.assign(category, review, {
          status: CATEGORY_OUTCOME[input.category.decision],
          note: input.category.decision === "approve" ? null : input.category.note,
        });

        if (input.category.decision === "approve") {
          const slugClash = await categoriesCollection().findOne(
            { slug: category.fields.slug },
            { session, projection: { _id: 1 } }
          );

          if (slugClash)
            throw conflict(
              `The slug "${category.fields.slug}" is taken now. Send the category back.`
            );

          const trackId = ObjectId.isValid(category.fields.trackId ?? "")
            ? new ObjectId(category.fields.trackId)
            : null;
          const track = trackId
            ? await tracksCollection().findOne(
                { _id: trackId },
                { session, projection: { _id: 1 } }
              )
            : null;

          if (!track) {
            throw badRequest("The category's track no longer exists. Send the category back.");
          }

          // Last in its track.
          const last = await categoriesCollection().findOne(
            { trackId: track._id },
            { session, sort: { order: -1 }, projection: { order: 1 } }
          );
          const categoryDoc: CategoryDoc = {
            _id: new ObjectId(),
            ...category.fields,
            trackId: track._id,
            // Published once it has a question: see below.
            isPublished: false,
            order: (last?.order ?? -1) + 1,
            createdAt: now,
            updatedAt: now,
          };

          await categoriesCollection().insertOne(categoryDoc, { session });
          category.createdId = categoryDoc._id;
        }
      }

      // 2. The questions.
      const seen = new Set<string>();
      // A proposed category goes live with its first approved question, once:
      // after that, publishing it is the admins' call.
      const hadLiveQuestion = doc.items.some(
        (i) => i.fields.categoryId === null && i.status === "approved"
      );
      let publishCategory = false;

      for (const decision of approving) {
        const item = findItem(doc, decision.itemId);
        const label = `Question ${position.get(decision.itemId)}`;
        const categoryId = item.fields.categoryId ?? category?.createdId ?? null;

        if (!categoryId) {
          problems.push(`${label}: its category doesn't exist`);
          continue;
        }

        const categoryExists = await categoriesCollection().countDocuments(
          { _id: categoryId },
          { session, limit: 1 }
        );

        if (!categoryExists) {
          problems.push(`${label}: its category was deleted. Send it back.`);
          continue;
        }

        const clash = await questionsCollection().findOne(
          {
            contentHash: item.contentHash,
            ...(item.targetId ? { _id: { $ne: item.targetId } } : {}),
          },
          { session, projection: { _id: 1 } }
        );

        if (clash || seen.has(item.contentHash)) {
          problems.push(`${label}: the same prompt and code is already in the bank. Send it back.`);
          continue;
        }
        seen.add(item.contentHash);

        const fields = { ...item.fields, categoryId, contentHash: item.contentHash };

        if (item.kind === "edit") {
          const live = await questionsCollection().findOne(
            { _id: item.targetId! },
            { session, projection: { updatedAt: 1 } }
          );

          if (!live) {
            problems.push(`${label}: the question it edits was deleted. Send it back.`);
            continue;
          }
          // The proposal was written against an older version: approving it as is would
          // silently undo whatever changed since. The admin's own version is a deliberate merge.
          if (!decision.fields && live.updatedAt.getTime() !== item.base!.updatedAt.getTime()) {
            problems.push(
              `${label}: the live question changed after this edit was proposed. Edit and approve to merge, or send it back.`
            );
            continue;
          }

          const { matchedCount } = await questionsCollection().updateOne(
            { _id: item.targetId!, updatedAt: live.updatedAt },
            { $set: { ...fields, updatedAt: now } },
            { session }
          );

          if (matchedCount === 0) {
            problems.push(
              `${label}: the live question changed while approving. Reload and review it again.`
            );
            continue;
          }
          item.resultId = item.targetId;
        } else {
          const question: QuestionDoc = {
            _id: new ObjectId(),
            ...fields,
            status: "published",
            stats: { answered: 0, correct: 0 },
            authorId: doc.authorId,
            createdAt: now,
            updatedAt: now,
          };

          await questionsCollection().insertOne(question, { session });
          item.resultId = question._id;
          if (item.fields.categoryId === null) publishCategory = true;
        }

        Object.assign(item, review, { status: "approved", note: null });
      }
      if (problems.length) throw badRequest(problems.join(" · "));

      if (publishCategory && !hadLiveQuestion && category?.createdId) {
        await categoriesCollection().updateOne(
          { _id: category.createdId, isPublished: false },
          { $set: { isPublished: true, updatedAt: now } },
          { session }
        );
      }

      // 3. Sent back or declined.
      for (const decision of input.items) {
        if (decision.decision === "approve") continue;
        Object.assign(findItem(doc, decision.itemId), review, {
          status: decision.decision === "changes" ? "changes_requested" : "declined",
          note: decision.note,
        });
      }

      // A declined category takes its questions that aren't live with it.
      let declined = input.items.filter((d) => d.decision === "decline").length;

      if (categoryDeclined) {
        for (const item of doc.items) {
          if (item.fields.categoryId !== null || !OPEN_ITEM.includes(item.status)) continue;
          Object.assign(item, review, { status: "declined", note: input.category!.note });
          declined += 1;
        }
      }

      // A proposed category with nothing left to put in it would never go live.
      if (
        category &&
        category.status !== "declined" &&
        doc.items.length > 0 &&
        doc.items.every((i) => i.status === "declined")
      ) {
        throw badRequest("Every question of the proposed category is declined: decline it too");
      }

      const sentBack = input.items.filter((d) => d.decision === "changes").length;
      const edited = approving.filter((d) => d.fields).length;
      const parts = [
        input.category && `category ${CATEGORY_SUMMARY[input.category.decision]}`,
        approving.length &&
          `${approving.length} approved${edited ? ` (${edited} edited by the admin)` : ""}`,
        sentBack && `${sentBack} sent back`,
        declined && `${declined} declined`,
      ].filter(Boolean);

      if (parts.length === 0) throw badRequest("Decide on at least one item");

      doc.history.push({ at: now, by: adminId, action: "reviewed", summary: parts.join(", ") });
      doc.reviewedAt = now;
      await save(doc, readAt, session);

      return { status: doc.status, approved: approving.length, sentBack, declined };
    })
  );
}
