import type { ObjectId } from "mongodb";
import { z } from "zod";

import { categoryInputSchema } from "./category.schema";
import type { CategoryColor, CategoryIconKey, Difficulty, QuestionType } from "./content.constants";
import type { Question, QuestionCode, QuestionOption, QuestionReference } from "./content.types";
import { objectIdSchema, proposalInputSchema } from "./question.schema";

/**
 * What a contributor sent in one go. A single new question or edit is a batch
 * of one; an import or a proposed category holds many items.
 */
export const SUBMISSION_KINDS = ["question", "edit", "import", "category"] as const;
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number];

/**
 * Per item (and per proposed category). Approved and declined items are final:
 * a declined one carries the admin's reason in `note` and can't be revised.
 */
export const ITEM_STATUSES = ["pending", "changes_requested", "approved", "declined"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

/**
 * Per batch, derived from its items on every write: `pending` while anything
 * waits for an admin, then `changes_requested` while anything waits for the
 * contributor, then `declined` if nothing in it was approved, else `approved`.
 * `draft` is a proposed category still being built.
 */
export const SUBMISSION_STATUSES = [
  "draft",
  "pending",
  "changes_requested",
  "approved",
  "declined",
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  draft: "Draft",
  pending: "Pending review",
  changes_requested: "Changes requested",
  approved: "Approved",
  declined: "Declined",
};

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  pending: "Pending",
  changes_requested: "Changes requested",
  approved: "Approved",
  declined: "Declined",
};

/** A question as proposed. `categoryId: null` is the submission's own proposed category. */
export type ProposedFieldsDoc = {
  categoryId: ObjectId | null;
  type: QuestionType;
  prompt: string;
  code: QuestionCode | null;
  options: QuestionOption[];
  correctOptionIds: string[];
  explanation: string;
  difficulty: Difficulty;
  tags: string[];
  references: QuestionReference[];
};

type Review = {
  status: ItemStatus;
  /**
   * The admin's note when asking for changes, or their reason when declining.
   * Kept after a resubmit so the history makes sense.
   */
  note: string | null;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  /** Bumped on every contributor revision, so an admin can't approve text they haven't seen. */
  version: number;
};

export type SubmissionItemDoc = Review & {
  id: ObjectId;
  kind: "new" | "edit";
  /** The live question an edit changes. */
  targetId: ObjectId | null;
  /** The live question when the edit was proposed, for the diff and the "changed since" check. */
  base: (ProposedFieldsDoc & { categoryId: ObjectId; updatedAt: Date }) | null;
  fields: ProposedFieldsDoc;
  contentHash: string;
  /** The question created or updated on approval. */
  resultId: ObjectId | null;
  /** The admin who rewrote the question while approving it. Absent on older items. */
  editedBy?: string | null;
};

export type ProposedCategoryFields = {
  /** The track it joins (stored as a string; older proposals may lack it). */
  trackId: string;
  name: string;
  slug: string;
  description: string;
  icon: CategoryIconKey;
  color: CategoryColor;
};

export type ProposedCategoryDoc = Review & {
  fields: ProposedCategoryFields;
  /** The category created on approval. */
  createdId: ObjectId | null;
};

export type SubmissionHistoryEntry = {
  at: Date;
  /** User id of the contributor or the admin. */
  by: string;
  action: "submitted" | "revised" | "reviewed";
  /** Short human summary, e.g. "2 approved, 1 sent back". */
  summary: string;
};

export type SubmissionDoc = {
  _id: ObjectId;
  authorId: string;
  kind: SubmissionKind;
  status: SubmissionStatus;
  category: ProposedCategoryDoc | null;
  items: SubmissionItemDoc[];
  history: SubmissionHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
  reviewedAt: Date | null;
};

// ---------------------------------------------------------------- client shapes

export type ProposedFields = Omit<ProposedFieldsDoc, "categoryId"> & { categoryId: string | null };

export type SubmissionItem = Omit<Review, "reviewedBy"> & {
  id: string;
  kind: "new" | "edit";
  targetId: string | null;
  base: (ProposedFields & { categoryId: string; updatedAt: Date }) | null;
  fields: ProposedFields;
  resultId: string | null;
  /** An admin changed it before approving: what went live isn't exactly what was proposed. */
  editedByAdmin: boolean;
};

export type ProposedCategory = Omit<Review, "reviewedBy"> & {
  fields: ProposedCategoryFields;
  /** Its track's name, or null if the track was deleted. */
  trackName: string | null;
  createdId: string | null;
};

export type SubmissionCounts = Record<ItemStatus, number> & { total: number };

export type SubmissionSummary = {
  id: string;
  kind: SubmissionKind;
  status: SubmissionStatus;
  /** One line: the prompt, the category name, or the import size. */
  label: string;
  author: { id: string; name: string } | null;
  counts: SubmissionCounts;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
};

export type SubmissionDetail = SubmissionSummary & {
  category: ProposedCategory | null;
  items: SubmissionItem[];
  history: SubmissionHistoryEntry[];
  /** Category names by id, for every category the items mention. */
  categoryNames: Record<string, string>;
};

/** What an admin sees for one item, on top of what the contributor sees. */
export type ReviewItem = SubmissionItem & {
  /** The live question an edit targets, as it is now. */
  live: Question | null;
  /** The target was deleted: the edit can't be approved. */
  targetMissing: boolean;
  /** The live question was edited after this edit was proposed. */
  changedSince: Date | null;
  /** The correct answer (or the question type) differs from the live question. */
  answerKeyChanged: boolean;
  /** Same prompt and code as a question in the bank, or another pending proposal. */
  duplicate: "bank" | "pending" | null;
};

export type ReviewDetail = Omit<SubmissionDetail, "items"> & {
  items: ReviewItem[];
  /** The proposed category's slug is already taken. */
  slugTaken: boolean;
};

// ---------------------------------------------------------------- inputs

/** A proposed category: everything an admin sets except "published" (approval publishes it). */
export const proposedCategorySchema = categoryInputSchema.omit({ isPublished: true });
export type ProposedCategoryInput = z.input<typeof proposedCategorySchema>;
export type ProposedCategoryValues = z.output<typeof proposedCategorySchema>;

const noteSchema = z.string().trim().max(1000, "At most 1000 characters").default("");

/**
 * `approve` puts it live, `changes` sends it back to be revised, `decline`
 * closes it for good. The last two need a note: what to change, or why not.
 */
export const DECISIONS = ["approve", "changes", "decline"] as const;
export type Decision = (typeof DECISIONS)[number];

const decisionFields = {
  decision: z.enum(DECISIONS),
  note: noteSchema,
  /** The item version the admin looked at. */
  version: z.int().min(0),
};

const notes = (d: { decision: Decision; note: string }, ctx: z.RefinementCtx) => {
  if (d.decision === "approve" || d.note.length > 0) return;
  ctx.addIssue({
    code: "custom",
    path: ["note"],
    message:
      d.decision === "decline"
        ? "Tell the contributor why it's declined"
        : "Tell the contributor what to change",
  });
};

export const itemDecisionSchema = z
  .object({
    itemId: objectIdSchema,
    ...decisionFields,
    /** The admin's own version of the question, approved in place of the contributor's. */
    fields: proposalInputSchema.nullish(),
  })
  .superRefine(notes)
  .refine((d) => !d.fields || d.decision === "approve", {
    path: ["fields"],
    message: "Only an approved question can be edited",
  });

/** Declining a proposed category declines its questions that aren't live yet too. */
export const categoryDecisionSchema = z.object(decisionFields).superRefine(notes);

export const applyDecisionsSchema = z.object({
  id: objectIdSchema,
  category: categoryDecisionSchema.nullish(),
  items: z.array(itemDecisionSchema).max(500),
});

export type ItemDecision = z.input<typeof itemDecisionSchema>;
export type ApplyDecisionsInput = z.input<typeof applyDecisionsSchema>;
