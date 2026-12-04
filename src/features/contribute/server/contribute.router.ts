import "server-only";

import { TRPCError } from "@trpc/server";
import { ObjectId } from "mongodb";
import { z } from "zod";

import * as categories from "@/features/core/server/categories.service";
import { getQuestionsToFix } from "@/features/core/server/questions-to-fix.service";
import * as questions from "@/features/core/server/questions.service";
import { listReports } from "@/features/core/server/reports.service";
import * as submissions from "@/features/core/server/submissions.service";
import * as tracks from "@/features/core/server/tracks.service";
import { DIFFICULTIES } from "@/features/core/types/content.constants";
import { objectIdSchema, proposalInputSchema } from "@/features/core/types/question.schema";
import {
  SUBMISSION_STATUSES,
  proposedCategorySchema,
} from "@/features/core/types/submission.types";
import { contributorProcedure, createTRPCRouter } from "@/services/trpc/init";

const idInput = z.object({ id: objectIdSchema });
const itemInput = idInput.extend({ itemId: objectIdSchema });
const fileInput = z.object({ file: z.unknown() });

/** The question bank as contributors see it: what players see (published, in a published category), read-only. */
const questionsRouter = createTRPCRouter({
  list: contributorProcedure
    .input(
      z.object({
        categoryId: objectIdSchema.nullish(),
        difficulty: z.enum(DIFFICULTIES).nullish(),
        tag: z.string().max(24).nullish(),
        q: z.string().max(100).nullish(),
        page: z.int().min(1).default(1),
        pageSize: z.int().min(5).max(100).default(20),
      })
    )
    .query(async ({ input }) =>
      questions.listQuestions({
        ...input,
        status: "published",
        categoryIds: (await categories.listPublishedCategories()).map((c) => c.id),
      })
    ),

  /** A published question, plus the caller's own open edit of it (they get one at a time). */
  byId: contributorProcedure.input(idInput).query(async ({ ctx, input }) => {
    const [question, published] = await Promise.all([
      questions.getQuestion(input.id),
      categories.listPublishedCategories(),
    ]);

    if (question.status !== "published" || !published.some((c) => c.id === question.categoryId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });
    }

    return {
      question,
      openEditId: await submissions.openEditFor(ctx.session.user.id, input.id),
    };
  }),
});

const submissionsRouter = createTRPCRouter({
  list: contributorProcedure
    .input(
      z.object({
        status: z.enum(SUBMISSION_STATUSES).nullish(),
        page: z.int().min(1).default(1),
      })
    )
    .query(({ ctx, input }) => submissions.listMySubmissions(ctx.session.user.id, input)),

  /** Sent back and draft counts, for the nav badge. */
  openCounts: contributorProcedure.query(({ ctx }) => submissions.countMyOpen(ctx.session.user.id)),

  byId: contributorProcedure
    .input(idInput)
    .query(({ ctx, input }) => submissions.getMySubmission(ctx.session.user.id, input.id)),

  submitQuestion: contributorProcedure
    .input(proposalInputSchema)
    .mutation(({ ctx, input }) => submissions.submitQuestion(ctx.session.user.id, input)),

  proposeEdit: contributorProcedure
    .input(idInput.extend({ values: proposalInputSchema }))
    .mutation(({ ctx, input }) =>
      submissions.proposeEdit(ctx.session.user.id, input.id, input.values)
    ),

  importPreview: contributorProcedure
    .input(fileInput)
    .mutation(({ input }) => submissions.previewContributorImport(input.file)),

  submitImport: contributorProcedure
    .input(fileInput)
    .mutation(({ ctx, input }) => submissions.submitImport(ctx.session.user.id, input.file)),

  reviseItem: contributorProcedure
    .input(itemInput.extend({ values: proposalInputSchema }))
    .mutation(({ ctx, input }) =>
      submissions.reviseItem(ctx.session.user.id, input.id, input.itemId, input.values)
    ),

  withdrawItem: contributorProcedure
    .input(itemInput)
    .mutation(({ ctx, input }) =>
      submissions.withdrawItem(ctx.session.user.id, input.id, input.itemId)
    ),

  delete: contributorProcedure
    .input(idInput)
    .mutation(({ ctx, input }) => submissions.deleteSubmission(ctx.session.user.id, input.id)),
});

/** A proposed category: built as a draft, then submitted with its questions. */
const proposedCategoryRouter = createTRPCRouter({
  create: contributorProcedure
    .input(proposedCategorySchema)
    .mutation(({ ctx, input }) => submissions.createCategoryDraft(ctx.session.user.id, input)),

  revise: contributorProcedure
    .input(idInput.extend({ values: proposedCategorySchema }))
    .mutation(({ ctx, input }) =>
      submissions.reviseCategory(ctx.session.user.id, input.id, input.values)
    ),

  addQuestion: contributorProcedure
    .input(idInput.extend({ values: proposalInputSchema }))
    .mutation(({ ctx, input }) =>
      submissions.addDraftItem(ctx.session.user.id, input.id, input.values)
    ),

  importPreview: contributorProcedure
    .input(idInput.extend(fileInput.shape))
    .mutation(({ ctx, input }) =>
      submissions.previewDraftImport(ctx.session.user.id, input.id, input.file)
    ),

  import: contributorProcedure
    .input(idInput.extend(fileInput.shape))
    .mutation(({ ctx, input }) =>
      submissions.importIntoDraft(ctx.session.user.id, input.id, input.file)
    ),

  submit: contributorProcedure
    .input(idInput)
    .mutation(({ ctx, input }) => submissions.submitDraft(ctx.session.user.id, input.id)),
});

export const contributeRouter = createTRPCRouter({
  /** Published categories, for the question form's picker and the format guide. */
  categories: contributorProcedure.query(() => categories.listPublishedCategories()),
  /** Published tracks, for a proposed category's track picker. */
  tracks: contributorProcedure.query(() => tracks.listPublishedTracks()),
  questions: questionsRouter,
  submissions: submissionsRouter,
  proposedCategory: proposedCategoryRouter,

  /**
   * Open player reports on questions players can see, read-only and without the
   * reporter: contributors never see player details or unpublished questions.
   */
  reports: contributorProcedure
    .input(z.object({ page: z.int().min(1).default(1) }))
    .query(async ({ input }) => {
      const result = await listReports({ status: "open", page: input.page, publishedOnly: true });

      return {
        ...result,
        items: result.items.map(({ reporter: _reporter, ...report }) => report),
      };
    }),

  questionsToFix: contributorProcedure.query(async () =>
    getQuestionsToFix(
      20,
      (await categories.listPublishedCategories()).map((c) => new ObjectId(c.id))
    )
  ),
});
