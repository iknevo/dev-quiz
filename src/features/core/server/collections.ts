import "server-only";

import type { CategoryDoc, QuestionDoc } from "../types/content.types";
import { ObjectId } from "mongodb";

import { db } from "@/lib/db";

export const categoriesCollection = () => db.collection<CategoryDoc>("categories");
export const questionsCollection = () => db.collection<QuestionDoc>("questions");

/** Parse an id that already passed `objectIdSchema`. */
export const oid = (id: string) => new ObjectId(id);
