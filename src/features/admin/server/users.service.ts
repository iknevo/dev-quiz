import "server-only";

import { TRPCError } from "@trpc/server";
import type { Filter } from "mongodb";

import { auth } from "@/lib/auth";

import {
  attemptsCollection,
  oid,
  userQuestionStatsCollection,
  usersCollection,
} from "@/features/core/server/collections";
import {
  getHistory,
  getOverview,
  getWeakTopics,
} from "@/features/core/server/player-stats.service";
import { type Role, type UserDoc, toRole } from "@/features/core/types/user.types";

export const USERS_PAGE_SIZE = 20;

export type UserRole = Role;
export type UserStatus = "active" | "banned";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  /** Banned right now (an expired ban counts as active; Better Auth lifts it at next sign-in). */
  banned: boolean;
  banReason: string | null;
  banExpires: Date | null;
  createdAt: Date;
  quizzes: number;
  answered: number;
  lastPlayedAt: Date | null;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isBannedNow = (u: UserDoc, now = new Date()) =>
  Boolean(u.banned) && (!u.banExpires || u.banExpires > now);

function toAdminUser(
  u: UserDoc,
  stats: { quizzes?: number; answered?: number; lastPlayedAt?: Date | null } = {}
): AdminUser {
  const banned = isBannedNow(u);

  return {
    id: u._id.toHexString(),
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    image: u.image ?? null,
    role: toRole(u.role),
    banned,
    banReason: banned ? (u.banReason ?? null) : null,
    banExpires: banned ? (u.banExpires ?? null) : null,
    createdAt: u.createdAt,
    quizzes: stats.quizzes ?? 0,
    answered: stats.answered ?? 0,
    lastPlayedAt: stats.lastPlayedAt ?? null,
  };
}

/** Finished quizzes, answers and last play time for a set of users. */
async function activityFor(userIds: string[]) {
  const [quizzes, answers] = await Promise.all([
    attemptsCollection()
      .aggregate<{ _id: string; n: number; last: Date }>([
        { $match: { userId: { $in: userIds }, status: "finished" } },
        { $group: { _id: "$userId", n: { $sum: 1 }, last: { $max: "$finishedAt" } } },
      ])
      .toArray(),
    userQuestionStatsCollection()
      .aggregate<{ _id: string; n: number }>([
        { $match: { userId: { $in: userIds } } },
        { $group: { _id: "$userId", n: { $sum: { $add: ["$correctCount", "$wrongCount"] } } } },
      ])
      .toArray(),
  ]);
  const byQuiz = new Map(quizzes.map((q) => [q._id, q]));
  const byAnswers = new Map(answers.map((a) => [a._id, a.n]));

  return (id: string) => ({
    quizzes: byQuiz.get(id)?.n ?? 0,
    lastPlayedAt: byQuiz.get(id)?.last ?? null,
    answered: byAnswers.get(id) ?? 0,
  });
}

export type UserFilter = {
  q?: string | null;
  role?: UserRole | null;
  status?: UserStatus | null;
};

function toMongoFilter(filter: UserFilter): Filter<UserDoc> {
  const now = new Date();
  const and: Filter<UserDoc>[] = [];
  const q = filter.q?.trim();

  // One box searches name or email (Better Auth's listUsers only searches one field).
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };

    and.push({ $or: [{ name: pattern }, { email: pattern }] });
  }
  // Players are anyone without a known higher role (Better Auth stores "user", old rows may have none).
  if (filter.role === "user") and.push({ role: { $nin: ["contributor", "admin"] } });
  else if (filter.role) and.push({ role: filter.role });
  if (filter.status === "banned") {
    and.push({ banned: true }, { $or: [{ banExpires: null }, { banExpires: { $gt: now } }] });
  }
  if (filter.status === "active") {
    and.push({ $or: [{ banned: { $ne: true } }, { banExpires: { $lte: now } }] });
  }

  return and.length ? { $and: and } : {};
}

export async function listUsers(filter: UserFilter & { page: number }) {
  const where = toMongoFilter(filter);
  const [docs, total] = await Promise.all([
    usersCollection()
      .find(where)
      .sort({ createdAt: -1, _id: -1 })
      .skip((filter.page - 1) * USERS_PAGE_SIZE)
      .limit(USERS_PAGE_SIZE)
      .toArray(),
    usersCollection().countDocuments(where),
  ]);
  const activity = await activityFor(docs.map((d) => d._id.toHexString()));

  return {
    items: docs.map((d) => toAdminUser(d, activity(d._id.toHexString()))),
    total,
    page: filter.page,
    pageCount: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)),
  };
}

async function findUser(id: string) {
  const user = await usersCollection().findOne({ _id: oid(id) });

  if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });

  return user;
}

/** One user with the same stats and history they see on their profile. */
export async function getUserDetail(id: string, historyPage: number) {
  const user = await findUser(id);
  const [activity, overview, history, weakTopics] = await Promise.all([
    activityFor([id]),
    getOverview(id),
    getHistory(id, historyPage),
    getWeakTopics(id),
  ]);

  return { user: toAdminUser(user, activity(id)), overview, history, weakTopics };
}

// ---------------------------------------------------------------- writes

/**
 * Writes go through Better Auth's internal adapter: the same calls its admin
 * plugin makes, without needing the admin's session cookie on the request.
 */
const adapter = async () => (await auth.$context).internalAdapter;

function refuseSelf(actorId: string, userId: string, message: string) {
  if (actorId === userId) throw new TRPCError({ code: "BAD_REQUEST", message });
}

export async function setUserRole(actorId: string, userId: string, role: UserRole) {
  refuseSelf(actorId, userId, "You can't change your own role. Ask another admin.");
  await findUser(userId);
  await (await adapter()).updateUser(userId, { role, updatedAt: new Date() });
}

/** Ban and sign out everywhere. `days: null` bans until lifted. */
export async function banUser(
  actorId: string,
  userId: string,
  input: { reason?: string | null; days?: number | null }
) {
  refuseSelf(actorId, userId, "You can't ban yourself.");

  const user = await findUser(userId);

  if (user.role === "admin") {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Remove their admin role before banning.",
    });
  }

  const db = await adapter();

  await db.updateUser(userId, {
    banned: true,
    banReason: input.reason?.trim() || "No reason given",
    banExpires: input.days ? new Date(Date.now() + input.days * 24 * 60 * 60 * 1000) : null,
    updatedAt: new Date(),
  });
  await db.deleteUserSessions(userId);
}

export async function unbanUser(userId: string) {
  await findUser(userId);
  await (
    await adapter()
  ).updateUser(userId, {
    banned: false,
    banReason: null,
    banExpires: null,
    updatedAt: new Date(),
  });
}

/** Sign the user out on every device. */
export async function revokeUserSessions(actorId: string, userId: string) {
  refuseSelf(actorId, userId, "Use Sign out to end your own session.");
  await findUser(userId);
  await (await adapter()).deleteUserSessions(userId);
}
