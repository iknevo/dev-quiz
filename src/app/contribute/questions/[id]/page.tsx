import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/common/page-header";
import { InfoIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";

import { protect } from "@/features/auth/utils/session";
import { ProposeEditForm } from "@/features/contribute/components/propose-edit-form";
import { HydrateClient, caller, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "Propose an edit · Contribute",
  robots: { index: false },
};

export default async function ProposeEditPage({ params }: PageProps<"/contribute/questions/[id]">) {
  const { id } = await params;

  await protect({ role: "contributor", returnTo: `/contribute/questions/${id}` });

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const found = await (await caller()).contribute.questions.byId({ id }).catch((error: unknown) => {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") return null;
    throw error;
  });

  if (!found) notFound();

  const { question, openEditId } = found;
  const { answered, correct } = question.stats;

  prefetch(trpc.contribute.categories.queryOptions());

  return (
    <HydrateClient>
      <PageHeader
        title="Propose an edit"
        description={
          answered
            ? `Answered ${answered} time(s), ${Math.round((correct / answered) * 100)}% correct.`
            : "Nobody has answered it yet."
        }
      />
      {openEditId ? (
        <Alert>
          <InfoIcon />
          <AlertDescription className="flex flex-wrap items-center gap-3">
            You already proposed an edit to this question. Change that one instead.
            <Link
              href={`/contribute/submissions/${openEditId}`}
              className={buttonVariants({ size: "sm" })}
            >
              Open my edit
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <ProposeEditForm question={question} />
      )}
    </HydrateClient>
  );
}
