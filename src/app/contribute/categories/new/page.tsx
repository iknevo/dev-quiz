import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";

import { protect } from "@/features/auth/utils/session";
import { NewCategory } from "@/features/contribute/components/new-category";
import { HydrateClient, prefetch, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "New category · Contribute", robots: { index: false } };

export default async function NewCategoryPage() {
  await protect({ role: "contributor", returnTo: "/contribute/categories/new" });

  prefetch(trpc.contribute.tracks.queryOptions());

  return (
    <HydrateClient>
      <PageHeader
        title="Propose a category"
        description="Name it first. You'll add its questions next, then send the whole thing for review."
      />
      <NewCategory />
    </HydrateClient>
  );
}
