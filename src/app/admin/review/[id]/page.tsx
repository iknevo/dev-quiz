import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReviewDetail } from "@/features/admin/components/review-detail";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Review submission · Admin", robots: { index: false } };

// No loading.tsx here: a streamed loading screen would turn this page's 404 into a 200.
export default async function ReviewSubmissionPage({ params }: PageProps<"/admin/review/[id]">) {
  const { id } = await params;

  await protect({ role: "admin", returnTo: `/admin/review/${id}` });

  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  const found = await getQueryClient()
    .fetchQuery(trpc.admin.review.byId.queryOptions({ id }))
    .catch((error: unknown) => {
      if (error instanceof TRPCError && error.code === "NOT_FOUND") return null;
      throw error;
    });

  if (!found) notFound();

  // The "edit and approve" form picks from every category.
  await getQueryClient().prefetchQuery(trpc.admin.categories.list.queryOptions());

  return (
    <HydrateClient>
      <ReviewDetail key={found.updatedAt.toISOString()} id={id} />
    </HydrateClient>
  );
}
