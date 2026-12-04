import { z } from "zod";

import { slugSchema } from "./category.schema";
import { DIFFICULTIES, MAX_IMPORT_ROWS, QUESTION_TYPES } from "./content.constants";
import {
  answerProblems,
  codeSchema,
  explanationSchema,
  importAnswerShape,
  optionId,
  promptSchema,
  referencesSchema,
  tagsSchema,
} from "./question.schema";

/**
 * One question in the v1 JSON format. Options are plain strings and `correct`
 * holds their zero-based indexes. `category` overrides the file's category.
 */
export const importRowSchema = z
  .object({
    category: slugSchema.optional(),
    type: z.enum(QUESTION_TYPES),
    prompt: promptSchema,
    code: codeSchema.nullish(),
    options: z.array(z.string().trim().min(1, "Option can't be empty").max(300)),
    correct: z.array(z.int().min(0)).min(1, "List the correct option indexes"),
    explanation: explanationSchema,
    difficulty: z.enum(DIFFICULTIES),
    tags: tagsSchema.default([]),
    references: referencesSchema.default([]),
  })
  .superRefine((row, ctx) => {
    const outOfRange = row.correct.filter((i) => i >= row.options.length);

    if (outOfRange.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["correct"],
        message: `Index ${outOfRange.join(", ")} is past the last option`,
      });
    }

    const texts = row.options.map((o) => o.trim().toLowerCase()).filter(Boolean);

    if (new Set(texts).size !== texts.length) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Two options have the same text",
      });
    }

    for (const message of answerProblems({
      type: row.type,
      optionCount: row.options.length,
      correctCount: new Set(row.correct).size,
    })) {
      ctx.addIssue({
        code: "custom",
        path: [message.includes("correct") ? "correct" : "options"],
        message,
      });
    }
  }, importAnswerShape);

export type ImportRow = z.output<typeof importRowSchema>;

/**
 * The file envelope. Rows stay `unknown` here so one bad row doesn't reject the
 * whole file: each row is checked on its own with `importRowSchema`.
 */
export const importFileSchema = z.object({
  version: z.literal(1, "Only version 1 files are supported"),
  category: slugSchema.optional(),
  questions: z
    .array(z.unknown())
    .min(1, "The file has no questions")
    .max(MAX_IMPORT_ROWS, `At most ${MAX_IMPORT_ROWS} questions per file`),
});

export type ImportFile = z.infer<typeof importFileSchema>;

/** v1 row → the stored shape (option ids, correct ids). */
export function rowToQuestionFields(row: ImportRow) {
  const options = row.options.map((text, i) => ({ id: optionId(i), text }));

  return {
    type: row.type,
    prompt: row.prompt,
    code: row.code ?? null,
    options,
    correctOptionIds: [...new Set(row.correct)].sort((a, b) => a - b).map(optionId),
    explanation: row.explanation,
    difficulty: row.difficulty,
    tags: row.tags,
    references: row.references,
  };
}

/** Stored question → v1 row (used by export). */
export function questionToRow(q: {
  type: ImportRow["type"];
  prompt: string;
  code?: ImportRow["code"];
  options: { id: string; text: string }[];
  correctOptionIds: string[];
  explanation: string;
  difficulty: ImportRow["difficulty"];
  tags: string[];
  references?: { title: string; url: string }[];
}) {
  return {
    type: q.type,
    prompt: q.prompt,
    ...(q.code ? { code: q.code } : {}),
    options: q.options.map((o) => o.text),
    correct: q.options.flatMap((o, i) => (q.correctOptionIds.includes(o.id) ? [i] : [])),
    explanation: q.explanation,
    difficulty: q.difficulty,
    tags: q.tags,
    ...(q.references?.length ? { references: q.references } : {}),
  };
}
