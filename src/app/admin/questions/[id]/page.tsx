import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { FlagIcon, PencilIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { QuestionForm } from "@/features/admin/components/question-form";
import { StatusBadge } from "@/features/admin/components/status-badge";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, caller, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Edit question · Admin", robots: { index: false } };

export default async function EditQuestionPage({ params }: PageProps<"/admin/questions/[id]">) {
  const { id } = await params;

  await protect({ role: "admin", returnTo: `/admin/questions/${id}` });

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const api = await caller();
  const question = await api.admin.questions.byId({ id }).catch((error: unknown) => {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") return null;
    throw error;
  });

  if (!question) notFound();

  const [openReports, openEdits] = await Promise.all([
    api.admin.reports.openCount({ id }),
    api.admin.review.openEdits({ id }),
  ]);

  prefetch(trpc.admin.categories.list.queryOptions());

  const { answered, correct } = question.stats;

  return (
    <HydrateClient>
      <PageHeader
        title="Edit question"
        description={
          answered
            ? `Answered ${answered} time(s), ${Math.round((correct / answered) * 100)}% correct.`
            : "Nobody has answered it yet."
        }
        actions={<StatusBadge status={question.status} />}
      />
      {openReports > 0 && (
        <Alert variant="destructive">
          <FlagIcon />
          <AlertDescription>
            Players have {openReports} open report{openReports === 1 ? "" : "s"} on this question.{" "}
            <Link href="/admin/reports" className="underline underline-offset-4">
              See reports
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {openEdits.length > 0 && (
        <Alert>
          <PencilIcon />
          <AlertDescription>
            Contributors proposed {openEdits.length} edit{openEdits.length === 1 ? "" : "s"} to this
            question. Saving here makes {openEdits.length === 1 ? "it" : "them"} out of date.{" "}
            <Link href={`/admin/review/${openEdits[0]}`} className="underline underline-offset-4">
              Review {openEdits.length === 1 ? "it" : "the first"}
            </Link>
          </AlertDescription>
        </Alert>
      )}
      <QuestionForm key={question.updatedAt.toISOString()} question={question} />
    </HydrateClient>
  );
}
