import type { Metadata } from "next";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { CategoryProgressList } from "@/features/core/components/category-progress-list";
import { HistoryTable } from "@/features/core/components/history-table";
import { ProfileTabs } from "@/features/core/components/profile-tabs";
import { RoleBadge } from "@/features/core/components/role-badge";
import { StatTiles } from "@/features/core/components/stat-tiles";
import { WeakTopicsList } from "@/features/core/components/weak-topics-list";
import { toProfileTab } from "@/features/core/utils/profile-tab";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { user } = await protect({ returnTo: "/profile" });
  const { page: rawPage, tab: rawTab } = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof rawPage === "string" ? rawPage : "1", 10) || 1);
  // A history page link from before the tabs (?page=2) still opens History.
  const tab = toProfileTab(rawTab ?? (page > 1 ? "history" : undefined));
  const api = await caller();
  // overview runs first so this browser's guest quizzes are claimed before history reads.
  const overview = await api.learner.overview();
  const [history, weakTopics] = await Promise.all([
    api.learner.history({ page }),
    api.learner.weakTopics(),
  ]);

  const playerCard = (
    <PixelFrame title="player.dat">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
        <dt className="pixel-label text-muted-foreground text-xs">Name</dt>
        <dd>{user.name}</dd>
        <dt className="pixel-label text-muted-foreground text-xs">Email</dt>
        <dd className="break-all">{user.email}</dd>
        <dt className="pixel-label text-muted-foreground text-xs">Role</dt>
        <dd>
          <RoleBadge role={user.role} />
        </dd>
      </dl>
    </PixelFrame>
  );

  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl">Profile</h1>

      {overview.answered === 0 ? (
        <>
          {playerCard}
          <PixelFrame title="no saves yet">
            <div className="flex flex-col items-start gap-3">
              <p>Play a quiz and your accuracy per category and history show up here.</p>
              <Link href="/play" className={buttonVariants()}>
                <PlayIcon />
                Play now
              </Link>
            </div>
          </PixelFrame>
        </>
      ) : (
        <ProfileTabs
          initialTab={tab}
          panels={{
            overview: (
              <>
                {playerCard}
                <StatTiles overview={overview} />
              </>
            ),
            categories: <CategoryProgressList categories={overview.categories} />,
            topics: <WeakTopicsList topics={weakTopics} />,
            history: (
              <HistoryTable
                history={history}
                pageHref={(n) =>
                  n <= 1 ? "/profile?tab=history" : `/profile?tab=history&page=${n}`
                }
              />
            ),
          }}
        />
      )}
    </main>
  );
}
