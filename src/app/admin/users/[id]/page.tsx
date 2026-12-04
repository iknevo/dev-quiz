import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PixelFrame } from "@/components/common/pixel-frame";
import { UserAvatar } from "@/components/common/user-avatar";
import { ArrowLeftIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

import { UserActions } from "@/features/admin/components/user-actions";
import { protect } from "@/features/auth/utils/session";
import { CategoryProgressList } from "@/features/core/components/category-progress-list";
import { HistoryTable } from "@/features/core/components/history-table";
import { RoleBadge } from "@/features/core/components/role-badge";
import { StatTiles } from "@/features/core/components/stat-tiles";
import { WeakTopicsList } from "@/features/core/components/weak-topics-list";
import { orNotFound } from "@/features/quiz/server/load";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "User · Admin", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default async function UserDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const { user: me } = await protect({ role: "admin", returnTo: `/admin/users/${id}` });

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof rawPage === "string" ? rawPage : "1", 10) || 1);
  const { user, overview, history, weakTopics } = await orNotFound(async () =>
    (await caller()).admin.users.byId({ id, historyPage: page })
  );
  const isSelf = user.id === me.id;

  return (
    <>
      <Link
        href="/admin/users"
        className={`${buttonVariants({ variant: "ghost", size: "sm" })} self-start`}
      >
        <ArrowLeftIcon />
        All users
      </Link>

      <PixelFrame title="user.dat" actions={<UserActions user={user} isSelf={isSelf} refresh />}>
        <div className="flex flex-wrap items-center gap-4">
          <span className="border-border size-16 shrink-0 overflow-hidden border-2">
            <UserAvatar image={user.image} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="text-2xl">
              {user.name}
              {isSelf && <span className="text-muted-foreground text-base"> (you)</span>}
            </h1>
            <p className="text-muted-foreground break-all">{user.email}</p>
            <div className="flex flex-wrap gap-1">
              <RoleBadge role={user.role} />
              {user.banned && <Badge variant="destructive">banned</Badge>}
              <Badge variant="outline">{user.emailVerified ? "verified" : "unverified"}</Badge>
            </div>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="pixel-label text-muted-foreground text-xs">Joined</dt>
          <dd>{dateFormat.format(user.createdAt)}</dd>
          <dt className="pixel-label text-muted-foreground text-xs">Last played</dt>
          <dd>{user.lastPlayedAt ? dateFormat.format(user.lastPlayedAt) : "Never"}</dd>
          {user.banned && (
            <>
              <dt className="pixel-label text-muted-foreground text-xs">Ban</dt>
              <dd className="text-destructive-strong">
                {user.banReason}
                {" · "}
                {user.banExpires ? `until ${dateFormat.format(user.banExpires)}` : "until lifted"}
              </dd>
            </>
          )}
        </dl>
      </PixelFrame>

      <StatTiles overview={overview} links={false} />
      <section aria-labelledby="progress-heading" className="flex flex-col gap-3">
        <h2 id="progress-heading" className="text-xl">
          Accuracy per category
        </h2>
        <CategoryProgressList categories={overview.categories} links={false} />
      </section>
      <section aria-labelledby="weak-heading" className="flex flex-col gap-3">
        <h2 id="weak-heading" className="text-xl">
          Weak topics
        </h2>
        <WeakTopicsList topics={weakTopics} links={false} />
      </section>
      <section aria-labelledby="history-heading" className="flex flex-col gap-3">
        <h2 id="history-heading" className="text-xl">
          History
        </h2>
        <HistoryTable
          history={history}
          linkResults={false}
          pageHref={(n) => (n <= 1 ? `/admin/users/${id}` : `/admin/users/${id}?page=${n}`)}
        />
      </section>
    </>
  );
}
