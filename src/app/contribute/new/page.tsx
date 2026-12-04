import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";

import { protect } from "@/features/auth/utils/session";
import { NewQuestionForm } from "@/features/contribute/components/new-question-form";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "New question · Contribute", robots: { index: false } };

export default async function NewContributionPage() {
  await protect({ role: "contributor", returnTo: "/contribute/new" });

  prefetch(trpc.contribute.categories.queryOptions());

  return (
    <HydrateClient>
      <PageHeader
        title="New question"
        description="Write it, check the preview, then send it for review."
      />
      <NewQuestionForm />
    </HydrateClient>
  );
}
