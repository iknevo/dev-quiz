import type { Metadata } from "next";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { PlayIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { CategoryProgressList } from "@/features/core/components/category-progress-list";
import { HistoryTable } from "@/features/core/components/history-table";
import { StatTiles } from "@/features/core/components/stat-tiles";
import { WeakTopicsList } from "@/features/core/components/weak-topics-list";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { user } = await protect({ returnTo: "/profile" });
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof rawPage === "string" ? rawPage : "1", 10) || 1);
  const api = await caller();
  // overview runs first so this browser's guest quizzes are claimed before history reads.
  const overview = await api.learner.overview();
  const history = await api.learner.history({ page });
  const weakTopics = await api.learner.weakTopics();

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl">Profile</h1>
      <PixelFrame title="player.dat">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          <dt className="pixel-label text-muted-foreground text-xs">Name</dt>
          <dd>{user.name}</dd>
          <dt className="pixel-label text-muted-foreground text-xs">Email</dt>
          <dd className="break-all">{user.email}</dd>
          <dt className="pixel-label text-muted-foreground text-xs">Role</dt>
          <dd>
            <Badge variant={user.role === "admin" ? "accent" : "secondary"}>
              {user.role ?? "user"}
            </Badge>
          </dd>
        </dl>
      </PixelFrame>

      {overview.answered === 0 ? (
        <PixelFrame title="no saves yet">
          <div className="flex flex-col items-start gap-3">
            <p>Play a quiz and your accuracy per category and history show up here.</p>
            <Link href="/play" className={buttonVariants()}>
              <PlayIcon />
              Play now
            </Link>
          </div>
        </PixelFrame>
      ) : (
        <>
          <StatTiles overview={overview} />
          <section aria-labelledby="progress-heading" className="flex flex-col gap-3">
            <h2 id="progress-heading" className="text-xl">
              Accuracy per category
            </h2>
            <CategoryProgressList categories={overview.categories} />
          </section>
          <section aria-labelledby="weak-heading" className="flex flex-col gap-3">
            <h2 id="weak-heading" className="text-xl">
              Weak topics
            </h2>
            <WeakTopicsList topics={weakTopics} />
          </section>
          <section aria-labelledby="history-heading" className="flex flex-col gap-3">
            <h2 id="history-heading" className="text-xl">
              History
            </h2>
            <HistoryTable
              history={history}
              pageHref={(n) => (n <= 1 ? "/profile" : `/profile?page=${n}`)}
            />
          </section>
        </>
      )}
    </main>
  );
}
