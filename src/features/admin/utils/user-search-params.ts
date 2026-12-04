import { createLoader, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs/server";

/** URL state of the users table. Shared by the page (prefetch) and the table. */
export const userSearchParams = {
  q: parseAsString.withDefault(""),
  role: parseAsStringLiteral(["admin", "user"] as const),
  status: parseAsStringLiteral(["active", "banned"] as const),
  page: parseAsInteger.withDefault(1),
};

export const loadUserSearchParams = createLoader(userSearchParams);

/** The exact `admin.users.list` input, so the server prefetch and the client share a cache key. */
export function toUserListInput(params: {
  q: string;
  role: "admin" | "user" | null;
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
