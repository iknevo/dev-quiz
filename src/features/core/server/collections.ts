import "server-only";

import type { AttemptDoc } from "../types/attempt-doc.types";
import type { CategoryDoc, QuestionDoc } from "../types/content.types";
import type { UserQuestionStatsDoc } from "../types/user-stats.types";
import { ObjectId } from "mongodb";

import { db } from "@/lib/db";

export const categoriesCollection = () => db.collection<CategoryDoc>("categories");
export const questionsCollection = () => db.collection<QuestionDoc>("questions");
export const attemptsCollection = () => db.collection<AttemptDoc>("attempts");
export const userQuestionStatsCollection = () =>
  db.collection<UserQuestionStatsDoc>("userQuestionStats");

/** Parse an id that already passed `objectIdSchema`. */
export const oid = (id: string) => new ObjectId(id);
