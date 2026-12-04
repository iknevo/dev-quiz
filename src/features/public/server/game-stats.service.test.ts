/** The home page's live numbers count only what players can actually play. */
import { afterAll, beforeAll, expect, it } from "vitest";

import type { TRPCContext } from "@/services/trpc/init";
import { startTestDb, stopTestDb } from "@/test/test-db";
import { defaultTrackId } from "@/test/tracks";

let root: typeof import("@/services/trpc/root");
let mongo: typeof import("@/lib/db");

const admin = () =>
  root.createCaller({
    headers: new Headers(),
    guestId: null,
    session: { user: { id: "admin", role: "admin", name: "Admin" }, session: {} },
  } as unknown as TRPCContext);

const row = (prompt: string) => ({
  type: "single",
  prompt,
  options: ["A", "B"],
  correct: [0],
  explanation: "Because A is the right one.",
  difficulty: "easy",
});

beforeAll(async () => {
  ({ mongo, root } = await startTestDb());
}, 120_000);

afterAll(stopTestDb);

let trackId: string;

it("counts playable questions and categories, and this week's finished quizzes", async () => {
  for (const name of ["questions", "categories", "attempts", "tracks"]) {
    await mongo.db.collection(name).deleteMany({});
  }
  trackId = await defaultTrackId(mongo.db);

  const api = admin();

  for (const [slug, isPublished] of [
    ["live", true],
    ["empty", true],
    ["hidden", false],
  ] as const) {
    await api.admin.categories.create({
      trackId,
      name: slug,
      slug,
      icon: "code",
      color: "sw-2",
      isPublished,
    });
  }
  await api.admin.questions.importCommit({
    publish: true,
    file: { version: 1, category: "live", questions: [row("Live one?"), row("Live two?")] },
  });
  await api.admin.questions.importCommit({
    file: { version: 1, category: "live", questions: [row("A draft?")] },
  });
  await api.admin.questions.importCommit({
    publish: true,
    file: { version: 1, category: "hidden", questions: [row("In a hidden category?")] },
  });

  const day = 24 * 60 * 60 * 1000;

  await mongo.db.collection("attempts").insertMany([
    { status: "finished", finishedAt: new Date(), userId: null },
    { status: "finished", finishedAt: new Date(Date.now() - 2 * day), userId: "u1" },
    { status: "finished", finishedAt: new Date(Date.now() - 9 * day), userId: "u1" },
    { status: "in_progress", finishedAt: null, userId: "u1" },
  ]);

  const { getGameStats } = await import("./game-stats.service");

  expect(await getGameStats()).toEqual({
    questions: 2,
    categories: 1,
    quizzesThisWeek: 2,
    quizzesPlayed: 3,
  });
});
