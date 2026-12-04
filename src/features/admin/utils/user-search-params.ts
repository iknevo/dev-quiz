import { createLoader, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs/server";

import { ROLES, type Role } from "@/features/core/types/user.types";

/** URL state of the users table. Shared by the page (prefetch) and the table. */
export const userSearchParams = {
  q: parseAsString.withDefault(""),
  role: parseAsStringLiteral(ROLES),
  status: parseAsStringLiteral(["active", "banned"] as const),
  page: parseAsInteger.withDefault(1),
};

export const loadUserSearchParams = createLoader(userSearchParams);

/** The exact `admin.users.list` input, so the server prefetch and the client share a cache key. */
export function toUserListInput(params: {
  q: string;
  role: Role | null;
  status: "active" | "banned" | null;
  page: number;
}) {
  return {
    q: params.q.trim() || null,
    role: params.role,
    status: params.status,
    page: Math.max(1, params.page),
  };
}
