import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { protect } from "@/features/auth/utils/session";
import { SubmissionView } from "@/features/contribute/components/submission-view";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Submission · Contribute", robots: { index: false } };

// No loading.tsx here: a streamed loading screen would turn this page's 404 into a 200.
export default async function SubmissionPage({
  params,
}: PageProps<"/contribute/submissions/[id]">) {
  const { id } = await params;

  await protect({ role: "contributor", returnTo: `/contribute/submissions/${id}` });

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const queryClient = getQueryClient();
  // The pickers' data loads alongside the submission (prefetchQuery never throws).
  const pickers = Promise.all([
    queryClient.prefetchQuery(trpc.contribute.categories.queryOptions()),
    queryClient.prefetchQuery(trpc.contribute.tracks.queryOptions()),
  ]);
  const found = await queryClient
    .fetchQuery(trpc.contribute.submissions.byId.queryOptions({ id }))
    .catch((error: unknown) => {
      if (error instanceof TRPCError && error.code === "NOT_FOUND") return null;
      throw error;
    });

  if (!found) notFound();

  await pickers;

  return (
    <HydrateClient>
      <SubmissionView id={id} />
    </HydrateClient>
  );
}
