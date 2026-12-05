import "server-only";

import { z } from "zod";

import { getDashboard } from "./dashboard.service";
import * as users from "./users.service";
import * as categories from "@/features/core/server/categories.service";
import * as questions from "@/features/core/server/questions.service";
import * as reports from "@/features/core/server/reports.service";
import * as submissions from "@/features/core/server/submissions.service";
import * as tracks from "@/features/core/server/tracks.service";
import { categoryInputSchema, trackInputSchema } from "@/features/core/types/category.schema";
import { DIFFICULTIES, QUESTION_STATUSES } from "@/features/core/types/content.constants";
import { objectIdSchema, questionInputSchema } from "@/features/core/types/question.schema";
import { REPORT_STATUSES } from "@/features/core/types/report.types";
import { applyDecisionsSchema } from "@/features/core/types/submission.types";
import { ROLES } from "@/features/core/types/user.types";
import { adminProcedure, createTRPCRouter } from "@/services/trpc/init";

const idInput = z.object({ id: objectIdSchema });
const idsInput = z.object({ ids: z.array(objectIdSchema).min(1).max(500) });

export const questionFilterSchema = z.object({
  categoryId: objectIdSchema.nullish(),
  status: z.enum(QUESTION_STATUSES).nullish(),
  difficulty: z.enum(DIFFICULTIES).nullish(),
  tag: z.string().max(24).nullish(),
  q: z.string().max(100).nullish(),
});

const tracksRouter = createTRPCRouter({
  list: adminProcedure.query(() => tracks.listTracks()),

  create: adminProcedure.input(trackInputSchema).mutation(({ input }) => tracks.createTrack(input)),

  update: adminProcedure
    .input(idInput.extend({ values: trackInputSchema }))
    .mutation(({ input }) => tracks.updateTrack(input.id, input.values)),

  setPublished: adminProcedure
    .input(idInput.extend({ isPublished: z.boolean() }))
    .mutation(({ input }) => tracks.setTrackPublished(input.id, input.isPublished)),

  move: adminProcedure
    .input(idInput.extend({ direction: z.enum(["up", "down"]) }))
    .mutation(({ input }) => tracks.moveTrack(input.id, input.direction)),

  delete: adminProcedure.input(idInput).mutation(({ input }) => tracks.deleteTrack(input.id)),
});

const categoriesRouter = createTRPCRouter({
  list: adminProcedure.query(() => categories.listCategories()),

  create: adminProcedure
    .input(categoryInputSchema)
    .mutation(({ input }) => categories.createCategory(input)),

  update: adminProcedure
    .input(idInput.extend({ values: categoryInputSchema }))
    .mutation(({ input }) => categories.updateCategory(input.id, input.values)),

  setPublished: adminProcedure
    .input(idInput.extend({ isPublished: z.boolean() }))
    .mutation(({ input }) => categories.setCategoryPublished(input.id, input.isPublished)),

  move: adminProcedure
    .input(idInput.extend({ direction: z.enum(["up", "down"]) }))
    .mutation(({ input }) => categories.moveCategory(input.id, input.direction)),

  delete: adminProcedure
    .input(idInput)
    .mutation(({ input }) => categories.deleteCategory(input.id)),
});

const questionsRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      questionFilterSchema.extend({
        page: z.int().min(1).default(1),
        pageSize: z.int().min(5).max(100).default(20),
      })
    )
    .query(({ input }) => questions.listQuestions(input)),

  tags: adminProcedure.query(() => questions.listTags()),

  byId: adminProcedure.input(idInput).query(({ input }) => questions.getQuestion(input.id)),

  create: adminProcedure
    .input(questionInputSchema)
    .mutation(({ input, ctx }) => questions.createQuestion(input, ctx.session.user.id)),

  update: adminProcedure
    .input(idInput.extend({ values: questionInputSchema }))
    .mutation(({ input }) => questions.updateQuestion(input.id, input.values)),

  setStatus: adminProcedure
    .input(idsInput.extend({ status: z.enum(QUESTION_STATUSES) }))
    .mutation(({ input }) => questions.setQuestionStatus(input.ids, input.status)),

  delete: adminProcedure
    .input(idsInput)
    .mutation(({ input }) => questions.deleteQuestions(input.ids)),

  /** The file is validated row by row inside the service, so it comes in untyped. */
  importPreview: adminProcedure
    .input(z.object({ file: z.unknown() }))
    .mutation(({ input }) => questions.previewImport(input.file)),

  importCommit: adminProcedure
    .input(z.object({ file: z.unknown(), publish: z.boolean().default(false) }))
    .mutation(({ input, ctx }) =>
      questions.commitImport(input.file, { publish: input.publish, authorId: ctx.session.user.id })
    ),

  export: adminProcedure
    .input(questionFilterSchema)
    .mutation(({ input }) => questions.exportQuestions(input)),
});

const userIdInput = z.object({ userId: objectIdSchema });

const usersRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      z.object({
        q: z.string().max(100).nullish(),
        role: z.enum(ROLES).nullish(),
        status: z.enum(["active", "banned"]).nullish(),
        page: z.int().min(1).default(1),
      })
    )
    .query(({ input }) => users.listUsers(input)),

  byId: adminProcedure
    .input(z.object({ id: objectIdSchema, historyPage: z.int().min(1).default(1) }))
    .query(({ input }) => users.getUserDetail(input.id, input.historyPage)),

  setRole: adminProcedure
    .input(userIdInput.extend({ role: z.enum(ROLES) }))
    .mutation(({ ctx, input }) => users.setUserRole(ctx.session.user.id, input.userId, input.role)),

  ban: adminProcedure
    .input(
      userIdInput.extend({
        reason: z.string().trim().max(200).nullish(),
        /** Days until the ban lifts; null bans until an admin lifts it. */
        days: z.int().min(1).max(3650).nullish(),
      })
    )
    .mutation(({ ctx, input }) => users.banUser(ctx.session.user.id, input.userId, input)),

  unban: adminProcedure.input(userIdInput).mutation(({ input }) => users.unbanUser(input.userId)),

  revokeSessions: adminProcedure
    .input(userIdInput)
    .mutation(({ ctx, input }) => users.revokeUserSessions(ctx.session.user.id, input.userId)),
});

const reportsRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      z.object({ status: z.enum(REPORT_STATUSES).default("open"), page: z.int().min(1).default(1) })
    )
    .query(({ input }) => reports.listReports(input)),

  /** Open reports on one question (shown on its edit page). */
  openCount: adminProcedure.input(idInput).query(({ input }) => reports.countOpenReports(input.id)),

  setStatus: adminProcedure
    .input(idsInput.extend({ status: z.enum(REPORT_STATUSES) }))
    .mutation(({ ctx, input }) =>
      reports.setReportStatus(input.ids, input.status, ctx.session.user.id)
    ),
});

const reviewRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      z.object({
        status: z.enum(["pending", "changes_requested", "approved", "declined"]).default("pending"),
        page: z.int().min(1).default(1),
      })
    )
    .query(({ input }) => submissions.listQueue(input)),

  byId: adminProcedure.input(idInput).query(({ input }) => submissions.getForReview(input.id)),

  decide: adminProcedure
    .input(applyDecisionsSchema)
    .mutation(({ ctx, input }) => submissions.applyDecisions(ctx.session.user.id, input)),

  pendingCount: adminProcedure.query(() => submissions.countPendingSubmissions()),

  /** Open proposed edits of one question (shown on its edit page). */
  openEdits: adminProcedure.input(idInput).query(({ input }) => submissions.openEditsOf(input.id)),
});

export const adminRouter = createTRPCRouter({
  tracks: tracksRouter,
  categories: categoriesRouter,
  questions: questionsRouter,
  users: usersRouter,
  reports: reportsRouter,
  review: reviewRouter,
  dashboard: adminProcedure.query(() => getDashboard()),
});
