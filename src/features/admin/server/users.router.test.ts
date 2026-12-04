/**
 * Integration tests for admin user management and the dashboard, against an
 * in-memory replica set (src/test/test-db.ts). Users and sessions are created
 * through Better Auth's internal adapter, so they're real Better Auth documents.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";
import { defaultTrackId } from "@/test/tracks";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");
let adapter: Awaited<(typeof import("@/lib/auth"))["auth"]["$context"]>["internalAdapter"];

const as = (id: string, role: "admin" | "user" = "admin") =>
  root.createCaller({
    headers: new Headers(),
    guestId: null,
    session: { user: { id, role, name: id }, session: {} },
  } as unknown as TRPCContext);

async function makeUser(name: string, extra: Record<string, unknown> = {}) {
  const user = await adapter.createUser(
    {
      name,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@test.dev`,
      emailVerified: true,
      ...extra,
    },
    { method: "admin" }
  );

  return user.id;
}

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
  adapter = (await (await import("@/lib/auth")).auth.$context).internalAdapter;
}, 120_000);

afterAll(stopTestDb);

let trackId: string;

beforeEach(async () => {
  for (const name of [
    "user",
    "session",
    "attempts",
    "userQuestionStats",
    "questions",
    "categories",
    "tracks",
  ]) {
    await mongo.db.collection(name).deleteMany({});
  }
  trackId = await defaultTrackId(mongo.db);
});

describe("listing", () => {
  it("searches name or email and filters by role and status", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });

    await makeUser("Grace Hopper");
    await makeUser("Linus Torvalds", { banned: true });
    await makeUser("Old Ban", { banned: true, banExpires: new Date(Date.now() - 1000) });

    const api = as(admin);
    const names = async (input: Parameters<typeof api.admin.users.list>[0]) =>
      (await api.admin.users.list(input)).items.map((u) => u.name).sort();

    expect(await names({ q: "grace" })).toEqual(["Grace Hopper"]);
    expect(await names({ q: "nobody" })).toEqual([]);
    expect(await names({ q: "linus.torvalds@" })).toEqual(["Linus Torvalds"]);
    expect(await names({ role: "admin" })).toEqual(["Ada Admin"]);
    expect(await names({ status: "banned" })).toEqual(["Linus Torvalds"]);
    // An expired ban counts as active.
    expect(await names({ status: "active" })).toEqual(["Ada Admin", "Grace Hopper", "Old Ban"]);
  });

  it("is admin only", async () => {
    const user = await makeUser("Plain User");

    await expect(as(user, "user").admin.users.list({})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("roles", () => {
  it("promotes and demotes, but never yourself", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });
    const grace = await makeUser("Grace Hopper");
    const api = as(admin);

    await api.admin.users.setRole({ userId: grace, role: "admin" });
    expect((await api.admin.users.byId({ id: grace })).user.role).toBe("admin");
    await api.admin.users.setRole({ userId: grace, role: "user" });
    expect((await api.admin.users.byId({ id: grace })).user.role).toBe("user");

    await expect(api.admin.users.setRole({ userId: admin, role: "user" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });
});

describe("bans", () => {
  it("bans with a reason and expiry, signs the user out, then unbans", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });
    const grace = await makeUser("Grace Hopper");
    const api = as(admin);

    await adapter.createSession(grace);
    expect(await adapter.listSessions(grace)).toHaveLength(1);

    await api.admin.users.ban({ userId: grace, reason: "Spam", days: 7 });

    const banned = (await api.admin.users.byId({ id: grace })).user;

    expect(banned).toMatchObject({ banned: true, banReason: "Spam" });
    expect(banned.banExpires!.getTime()).toBeGreaterThan(Date.now() + 6 * 86_400_000);
    expect(await adapter.listSessions(grace)).toHaveLength(0);

    await api.admin.users.unban({ userId: grace });
    expect((await api.admin.users.byId({ id: grace })).user).toMatchObject({
      banned: false,
      banReason: null,
    });
  });

  it("refuses banning yourself or another admin", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });
    const other = await makeUser("Other Admin", { role: "admin" });
    const api = as(admin);

    await expect(api.admin.users.ban({ userId: admin })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(api.admin.users.ban({ userId: other })).rejects.toThrow(/admin role/);
  });

  it("signs a user out everywhere", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });
    const grace = await makeUser("Grace Hopper");

    await adapter.createSession(grace);
    await adapter.createSession(grace);
    await as(admin).admin.users.revokeSessions({ userId: grace });
    expect(await adapter.listSessions(grace)).toHaveLength(0);
  });

  it("returns NOT_FOUND for an unknown user", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });

    await expect(
      as(admin).admin.users.byId({ id: "65a000000000000000000099" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("dashboard", () => {
  it("counts users and lists questions most players get wrong, hardest first", async () => {
    const admin = await makeUser("Ada Admin", { role: "admin" });

    await makeUser("Grace Hopper");
    await makeUser("Linus Torvalds", { banned: true });

    const api = as(admin);

    await api.admin.categories.create({
      trackId,
      name: "React",
      slug: "react",
      icon: "code",
      color: "sw-10",
      isPublished: true,
    });
    await api.admin.questions.importCommit({
      publish: true,
      file: {
        version: 1,
        category: "react",
        questions: ["Easy one?", "Hard one?", "Tricky one?", "Coin flip?", "Too new?"].map(
          (prompt) => ({
            type: "single",
            prompt,
            options: ["A", "B"],
            correct: [0],
            explanation: "Because A is right.",
            difficulty: "easy",
          })
        ),
      },
    });

    const set = (prompt: string, answered: number, correct: number) =>
      mongo.db
        .collection("questions")
        .updateOne({ prompt }, { $set: { stats: { answered, correct } } });

    await set("Easy one?", 10, 9);
    await set("Hard one?", 10, 2);
    await set("Tricky one?", 10, 4);
    // Exactly half right isn't "most players get it wrong".
    await set("Coin flip?", 10, 5);
    await set("Too new?", 2, 0);

    const dashboard = await api.admin.dashboard();

    expect(dashboard.users).toMatchObject({ total: 3, admins: 1, banned: 1, newThisWeek: 3 });
    expect(dashboard.questions.published).toBe(5);
    expect(dashboard.questionsToFix.map((q) => [q.prompt, q.accuracy])).toEqual([
      ["Hard one?", 20],
      ["Tricky one?", 40],
    ]);
  });
});
