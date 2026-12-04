import "server-only";

import type {
  QuestionReportDoc,
  ReportReason,
  ReportStatus,
  reportInputSchema,
} from "../types/report.types";
import { TRPCError } from "@trpc/server";
import { type Filter, MongoServerError, ObjectId } from "mongodb";
import type { z } from "zod";

import {
  attemptsCollection,
  categoriesCollection,
  oid,
  questionReportsCollection,
  questionsCollection,
  usersCollection,
} from "./collections";

/**
 * A signed-in player reports a published question they have answered, so
 * nobody can file reports about questions they never saw.
 */
export async function createReport(userId: string, input: z.output<typeof reportInputSchema>) {
  const questionId = oid(input.questionId);
  const [question, answered] = await Promise.all([
    questionsCollection().findOne(
      { _id: questionId, status: "published" },
      { projection: { _id: 1 } }
    ),
    attemptsCollection().countDocuments(
      { userId, items: { $elemMatch: { questionId, answeredAt: { $ne: null } } } },
      { limit: 1 }
    ),
  ]);

  if (!question || answered === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });
  }

  try {
    await questionReportsCollection().insertOne({
      _id: new ObjectId(),
      questionId,
      userId,
      reason: input.reason,
      note: input.note,
      status: "open",
      createdAt: new Date(),
      resolvedAt: null,
      resolvedBy: null,
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "You already reported this question. We'll look at it soon.",
      });
    }
    throw error;
  }

  return { ok: true };
}

export const REPORTS_PAGE_SIZE = 20;

export type ReportRow = {
  id: string;
  reason: ReportReason;
  note: string;
  status: ReportStatus;
  createdAt: Date;
  question: { id: string; prompt: string; category: string } | null;
  reporter: { id: string; name: string; email: string } | null;
};

/**
 * Reports for the admin inbox, newest first, with their question and reporter.
 * `publishedOnly` keeps reports on published questions only (for contributors).
 */
export async function listReports({
  status,
  page,
  publishedOnly = false,
}: {
  status: ReportStatus;
  page: number;
  publishedOnly?: boolean;
}) {
  const where: Filter<QuestionReportDoc> = { status };

  if (publishedOnly) {
    // Start from the reported questions (few) and keep those players can see.
    const [reported, liveCategories] = await Promise.all([
      questionReportsCollection().distinct("questionId", { status }),
      categoriesCollection().distinct("_id", { isPublished: true }),
    ]);
    const visible = await questionsCollection().distinct("_id", {
      _id: { $in: reported },
      status: "published",
      categoryId: { $in: liveCategories },
    });

    where.questionId = { $in: visible };
  }
  const [docs, total] = await Promise.all([
    questionReportsCollection()
      .find(where)
      .sort({ createdAt: -1 })
      .skip((page - 1) * REPORTS_PAGE_SIZE)
      .limit(REPORTS_PAGE_SIZE)
      .toArray(),
    questionReportsCollection().countDocuments(where),
  ]);
  const userIds = [...new Set(docs.map((d) => d.userId))].filter(ObjectId.isValid);
  const [questions, users] = await Promise.all([
    questionsCollection()
      .find(
        { _id: { $in: docs.map((d) => d.questionId) } },
        { projection: { prompt: 1, categoryId: 1 } }
      )
      .toArray(),
    usersCollection()
      .find({ _id: { $in: userIds.map((id) => new ObjectId(id)) } })
      .toArray(),
  ]);
  const categories = await categoriesCollection()
    .find({ _id: { $in: questions.map((q) => q.categoryId) } }, { projection: { name: 1 } })
    .toArray();
  const questionById = new Map(questions.map((q) => [q._id.toHexString(), q]));
  const userById = new Map(users.map((u) => [u._id.toHexString(), u]));
  const categoryName = new Map(categories.map((c) => [c._id.toHexString(), c.name]));

  const items: ReportRow[] = docs.map((d) => {
    const question = questionById.get(d.questionId.toHexString());
    const user = userById.get(d.userId);

    return {
      id: d._id.toHexString(),
      reason: d.reason,
      note: d.note,
      status: d.status,
      createdAt: d.createdAt,
      question: question
        ? {
            id: question._id.toHexString(),
            prompt: question.prompt,
            category: categoryName.get(question.categoryId.toHexString()) ?? "—",
          }
        : null,
      reporter: user ? { id: d.userId, name: user.name, email: user.email } : null,
    };
  });

  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / REPORTS_PAGE_SIZE)),
  };
}

/** Resolve, dismiss or reopen reports. Reopening clears who closed them. */
export async function setReportStatus(ids: string[], status: ReportStatus, adminId: string) {
  const closing = status !== "open";

  try {
    const { modifiedCount } = await questionReportsCollection().updateMany(
      { _id: { $in: ids.map(oid) } },
      {
        $set: {
          status,
          resolvedAt: closing ? new Date() : null,
          resolvedBy: closing ? adminId : null,
        },
      }
    );

    return { updated: modifiedCount };
  } catch (error) {
    // Reopening would make two open reports from one user for one question.
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "That player already has an open report for this question.",
      });
    }
    throw error;
  }
}

export const countOpenReports = (questionId?: string) =>
  questionReportsCollection().countDocuments({
    status: "open",
    ...(questionId ? { questionId: oid(questionId) } : {}),
  });
