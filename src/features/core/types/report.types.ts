import type { ObjectId } from "mongodb";
import { z } from "zod";

import { objectIdSchema } from "./question.schema";

export const REPORT_REASONS = ["wrong_answer", "unclear", "typo", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  wrong_answer: "The answer is wrong",
  unclear: "The question is unclear",
  typo: "Typo or formatting",
  other: "Something else",
};

export const REPORT_STATUSES = ["open", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** A player's report that a question is broken. One open report per user and question. */
export type QuestionReportDoc = {
  _id: ObjectId;
  questionId: ObjectId;
  userId: string;
  reason: ReportReason;
  note: string;
  status: ReportStatus;
  createdAt: Date;
  resolvedAt: Date | null;
  /** The admin who resolved or dismissed it. */
  resolvedBy: string | null;
};

export const reportInputSchema = z
  .object({
    questionId: objectIdSchema,
    reason: z.enum(REPORT_REASONS),
    note: z.string().trim().max(500, "At most 500 characters").default(""),
  })
  .refine((r) => r.reason !== "other" || r.note.length > 0, {
    path: ["note"],
    message: "Tell us what's wrong",
  });

export type ReportInput = z.input<typeof reportInputSchema>;
