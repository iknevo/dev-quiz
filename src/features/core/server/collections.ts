import "server-only";

import type { AttemptDoc } from "../types/attempt-doc.types";
import type { CategoryDoc, QuestionDoc, TrackDoc } from "../types/content.types";
import type { QuestionReportDoc } from "../types/report.types";
import type { SubmissionDoc } from "../types/submission.types";
import type { BookmarkDoc, UserQuestionStatsDoc } from "../types/user-stats.types";
import type { UserDoc } from "../types/user.types";
import { ObjectId } from "mongodb";

import { db } from "@/lib/db";

export const tracksCollection = () => db.collection<TrackDoc>("tracks");
export const categoriesCollection = () => db.collection<CategoryDoc>("categories");
export const questionsCollection = () => db.collection<QuestionDoc>("questions");
/** Better Auth's users. Read-only here: writes go through Better Auth. */
export const usersCollection = () => db.collection<UserDoc>("user");
export const attemptsCollection = () => db.collection<AttemptDoc>("attempts");
export const userQuestionStatsCollection = () =>
  db.collection<UserQuestionStatsDoc>("userQuestionStats");
export const bookmarksCollection = () => db.collection<BookmarkDoc>("bookmarks");
export const questionReportsCollection = () => db.collection<QuestionReportDoc>("questionReports");
/** Contributors' proposals waiting for (or past) an admin's review. */
export const submissionsCollection = () => db.collection<SubmissionDoc>("submissions");

/** Parse an id that already passed `objectIdSchema`. */
export const oid = (id: string) => new ObjectId(id);
