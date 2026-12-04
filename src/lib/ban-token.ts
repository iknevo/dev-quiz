import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

/**
 * A banned user's id, signed with the auth secret. Better Auth puts it in the
 * BANNED_USER error, and sign-in flows carry it to /sign-in, which loads the
 * ban (reason, end date) from the database. Signing means a crafted URL can't
 * make the page show someone else's ban or invented text.
 */
const sign = (userId: string, secret: string) =>
  createHmac("sha256", secret).update(`ban:${userId}`).digest("base64url").slice(0, 32);

export function signBanToken(userId: string, secret = env.BETTER_AUTH_SECRET) {
  return `${userId}.${sign(userId, secret)}`;
}

/** The user id, or null if the token is malformed or its signature doesn't match. */
export function verifyBanToken(token: string | null | undefined, secret = env.BETTER_AUTH_SECRET) {
  const match = token?.match(/^([a-f\d]{24})\.([\w-]{32})$/i);

  if (!match) return null;

  const [, userId, signature] = match;
  const expected = Buffer.from(sign(userId, secret));
  const given = Buffer.from(signature);

  return expected.length === given.length && timingSafeEqual(expected, given) ? userId : null;
}
