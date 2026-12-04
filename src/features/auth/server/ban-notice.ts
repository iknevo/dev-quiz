import "server-only";

import { verifyBanToken } from "@/lib/ban-token";

import { oid, usersCollection } from "@/features/core/server/collections";

export type BanNotice = { reason: string | null; until: Date | null };

/**
 * The ban to explain on the sign-in page, read from the database for the user
 * the signed token names. Null when the token is bad or the ban has ended
 * (Better Auth lifts expired bans at the next sign-in).
 */
export async function getBanNotice(token: string | null): Promise<BanNotice | null> {
  const userId = verifyBanToken(token);

  if (!userId) return null;

  const user = await usersCollection().findOne(
    { _id: oid(userId) },
    { projection: { banned: 1, banReason: 1, banExpires: 1 } }
  );

  if (!user?.banned || (user.banExpires && user.banExpires <= new Date())) return null;

  return { reason: user.banReason ?? null, until: user.banExpires ?? null };
}
