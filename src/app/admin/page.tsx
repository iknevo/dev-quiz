import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { QuestionsToFix } from "@/features/core/components/questions-to-fix";
import { caller } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function AdminDashboardPage() {
  const { user } = await protect({ role: "admin", returnTo: "/admin" });
  const dashboard = await (await caller()).admin.dashboard();
  const tiles = [
    {
      label: "Users",
      value: dashboard.users.total,
      detail: [
        `+${dashboard.users.newThisWeek} this week`,
        plural(dashboard.users.admins, "admin"),
        dashboard.users.contributors && plural(dashboard.users.contributors, "contributor"),
        dashboard.users.banned && `${dashboard.users.banned} banned`,
      ]
        .filter(Boolean)
        .join(" · "),
      href: "/admin/users",
    },
    {
      label: "Quizzes played",
      value: dashboard.quizzes.finished,
      detail: `+${dashboard.quizzes.thisWeek} this week · ${dashboard.quizzes.byGuests} by guests`,
    },
    {
      label: "Published questions",
      value: dashboard.questions.published,
      detail: `${dashboard.questions.draft} draft · ${dashboard.questions.archived} archived`,
      href: "/admin/questions",
    },
    {
      label: "Categories",
      value: dashboard.categories.published,
      detail: `${dashboard.categories.total} total`,
      href: "/admin/categories",
    },
    {
      label: "Pending reviews",
      value: dashboard.pendingReviews,
      detail: dashboard.pendingReviews ? "Contributors are waiting" : "Queue is empty",
      href: "/admin/review",
    },
    {
      label: "Open reports",
      value: dashboard.openReports,
      detail: dashboard.openReports ? "Players flagged a problem" : "Nothing flagged",
      href: "/admin/reports",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user.name}.`}
        actions={
          <>
            <Link href="/admin/questions/import" className={buttonVariants({ variant: "outline" })}>
              Import JSON
            </Link>
            <Link href="/admin/questions/new" className={buttonVariants()}>
              New question
            </Link>
          </>
        }
      />

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="border-pixel-shadow bg-card pixel-shadow-sm border-2 p-4"
          >
            <dt className="pixel-label text-muted-foreground text-xs">{tile.label}</dt>
            <dd className="mt-1 flex flex-col gap-1">
              <span className="pixel-label text-3xl tabular-nums">
                {tile.href ? (
                  <Link href={tile.href} className="underline-offset-4 hover:underline">
                    {tile.value}
                  </Link>
                ) : (
                  tile.value
                )}
              </span>
              <span className="text-muted-foreground text-xs">{tile.detail}</span>
            </dd>
          </div>
        ))}
      </dl>

      <QuestionsToFix questions={dashboard.questionsToFix} />
    </>
  );
}
