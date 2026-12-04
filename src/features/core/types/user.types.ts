import type { ObjectId } from "mongodb";

/** Roles from least to most trusted: each role can do everything the ones before it can. */
export const ROLES = ["user", "contributor", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  user: "Player",
  contributor: "Contributor",
  admin: "Admin",
};

/** A stored role, or "user" for anything missing or unknown. */
export function toRole(role: string | null | undefined): Role {
  return (ROLES as readonly string[]).includes(role ?? "") ? (role as Role) : "user";
}

/** Whether a stored role is at least `min`. */
export function hasRole(role: string | null | undefined, min: Role): boolean {
  return ROLES.indexOf(toRole(role)) >= ROLES.indexOf(min);
}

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
