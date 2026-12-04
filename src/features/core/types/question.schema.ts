import { z } from "zod";

import {
  CODE_LANGS,
  DIFFICULTIES,
  MAX_OPTIONS,
  MAX_REFERENCES,
  MAX_TAGS,
  MIN_OPTIONS,
  QUESTION_STATUSES,
  QUESTION_TYPES,
  type QuestionType,
} from "./content.constants";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const codeSchema = z.object({
  lang: z.enum(CODE_LANGS),
  source: z
    .string()
    .min(1, "Add some code or remove the block")
    .max(4000, "At most 4000 characters"),
});

export const optionSchema = z.object({
  id: z.string().min(1).max(16),
  text: z.string().trim().min(1, "Option can't be empty").max(300, "At most 300 characters"),
});

export const tagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(24, "Tags are at most 24 characters")
  .regex(/^[a-z0-9][a-z0-9.+#-]*$/, "Tags use lowercase letters, digits and - . + #");

export const tagsSchema = z
  .array(tagSchema)
  .max(MAX_TAGS, `At most ${MAX_TAGS} tags`)
  .transform((tags) => [...new Set(tags)]);

/** "Learn more" links shown under the explanation. Web links only. */
export const referenceSchema = z.object({
  title: z.string().trim().min(1, "Give the link a title").max(100, "At most 100 characters"),
  url: z
    .url({ protocol: /^https?$/, error: "Use a full http(s) link" })
    .max(500, "At most 500 characters"),
});

export const referencesSchema = z
  .array(referenceSchema)
  .max(MAX_REFERENCES, `At most ${MAX_REFERENCES} links`);

export const promptSchema = z
  .string()
  .trim()
  .min(5, "At least 5 characters")
  .max(2000, "At most 2000 characters");

export const explanationSchema = z
  .string()
  .trim()
  .min(10, "Explain the answer in at least 10 characters")
  .max(4000, "At most 4000 characters");

type AnswerShape = { type: QuestionType; optionCount: number; correctCount: number };

/**
 * The answer rules shared by the question form and the JSON import.
 * Returns human-readable problems; empty when the shape is valid.
 */
export function answerProblems({ type, optionCount, correctCount }: AnswerShape): string[] {
  const problems: string[] = [];

  if (type === "true_false" && optionCount !== 2) {
    problems.push("A true/false question has exactly 2 options");
  } else if (optionCount < MIN_OPTIONS || optionCount > MAX_OPTIONS) {
    problems.push(`Use ${MIN_OPTIONS} to ${MAX_OPTIONS} options`);
  }

  if (type === "multiple") {
    if (correctCount < 1) problems.push("Mark at least one correct option");
  } else if (correctCount !== 1) {
    problems.push("Mark exactly one correct option");
  }

  return problems;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isType = (value: unknown) => (QUESTION_TYPES as readonly unknown[]).includes(value);

/*
 * Zod skips refinements once any field has an issue. These guards let the
 * answer rules run anyway whenever the fields they read have the right shape,
 * so a form (or an import row) reports every problem at once.
 */
export const formAnswerShape = {
  when: ({ value }: { value: unknown }) =>
    isRecord(value) &&
    isType(value.type) &&
    Array.isArray(value.correctOptionIds) &&
    Array.isArray(value.options) &&
    value.options.every(
      (o) => isRecord(o) && typeof o.id === "string" && typeof o.text === "string"
    ),
};

export const importAnswerShape = {
  when: ({ value }: { value: unknown }) =>
    isRecord(value) &&
    isType(value.type) &&
    Array.isArray(value.correct) &&
    Array.isArray(value.options) &&
    value.options.every((o) => typeof o === "string"),
};

const questionFieldsShape = {
  categoryId: objectIdSchema,
  type: z.enum(QUESTION_TYPES),
  prompt: promptSchema,
  code: codeSchema.nullish(),
  options: z.array(optionSchema),
  correctOptionIds: z.array(z.string()),
  explanation: explanationSchema,
  difficulty: z.enum(DIFFICULTIES),
  tags: tagsSchema.default([]),
  references: referencesSchema.default([]),
};

type AnswerFields = {
  options: { id: string; text: string }[];
  correctOptionIds: string[];
  type: QuestionType;
};

function checkAnswers(q: AnswerFields, ctx: z.RefinementCtx) {
  const ids = q.options.map((o) => o.id);

  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Option ids must be unique" });
  }

  // Blank options already have their own error.
  const texts = q.options.map((o) => o.text.trim().toLowerCase()).filter(Boolean);

  if (new Set(texts).size !== texts.length) {
    ctx.addIssue({
      code: "custom",
      path: ["options"],
      message: "Two options have the same text",
    });
  }

  const unknown = q.correctOptionIds.filter((id) => !ids.includes(id));

  if (unknown.length > 0) {
    ctx.addIssue({
      code: "custom",
      path: ["correctOptionIds"],
      message: "A correct answer points at a missing option",
    });
  }

  for (const message of answerProblems({
    type: q.type,
    optionCount: q.options.length,
    correctCount: new Set(q.correctOptionIds).size,
  })) {
    ctx.addIssue({
      code: "custom",
      path: [message.includes("correct") ? "correctOptionIds" : "options"],
      message,
    });
  }
}

/** What an admin submits when creating or editing a question. */
export const questionInputSchema = z
  .object({ ...questionFieldsShape, status: z.enum(QUESTION_STATUSES).default("draft") })
  .superRefine(checkAnswers, formAnswerShape);

/**
 * What a contributor proposes: a question without a status (an admin decides
 * when it goes live). `categoryId: null` means the submission's own proposed
 * category, which doesn't exist until it's approved.
 */
export const proposalInputSchema = z
  .object({ ...questionFieldsShape, categoryId: objectIdSchema.nullable() })
  .superRefine(checkAnswers, formAnswerShape);

export type ProposalInput = z.input<typeof proposalInputSchema>;
export type ProposalValues = z.output<typeof proposalInputSchema>;

export type QuestionInput = z.input<typeof questionInputSchema>;
export type QuestionValues = z.output<typeof questionInputSchema>;

/** Stable option ids: "o1", "o2", … */
export const optionId = (index: number) => `o${index + 1}`;
