import "server-only";

import {
  attemptsCollection,
  bookmarksCollection,
  questionReportsCollection,
  questionsCollection,
  submissionsCollection,
  userQuestionStatsCollection,
} from "./collections";

/**
 * Removes everything DevQuiz stores about a user, outside Better Auth's own
 * collections (user, session, account), which Better Auth deletes itself.
 * Runs from the `beforeDelete` hook when an account is deleted.
 *
 * Questions the user wrote stay, without an author, and their submissions
 * (proposals) go: anything approved already lives in `questions`.
 * `questions.stats` holds only totals, so it is left alone.
 */
export async function deleteUserData(userId: string) {
  await Promise.all([
    attemptsCollection().deleteMany({ $or: [{ userId }, { "claimLock.userId": userId }] }),
    userQuestionStatsCollection().deleteMany({ userId }),
    bookmarksCollection().deleteMany({ userId }),
    questionReportsCollection().deleteMany({ userId }),
    questionsCollection().updateMany({ authorId: userId }, { $set: { authorId: null } }),
    submissionsCollection().deleteMany({ authorId: userId }),
  ]);
}
