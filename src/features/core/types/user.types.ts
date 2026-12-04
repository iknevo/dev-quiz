import type { ObjectId } from "mongodb";

/**
 * Better Auth's `user` document (Mongo adapter), including the admin plugin's
 * fields. Better Auth owns writes; the app reads it for admin screens.
 */
export type UserDoc = {
  _id: ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: string | null;
  banned?: boolean | null;
  banReason?: string | null;
  banExpires?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
