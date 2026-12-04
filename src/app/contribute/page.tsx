import type { Metadata } from "next";

import { protect } from "@/features/auth/utils/session";
import { MySubmissions } from "@/features/contribute/components/my-submissions";
import {
  loadSubmissionSearchParams,
  toSubmissionListInput,
} from "@/features/contribute/utils/search-params";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = {
  title: "My submissions · Contribute",
  robots: { index: false },
};

export default async function ContributePage({ searchParams }: PageProps<"/contribute">) {
  await protect({ role: "contributor", returnTo: "/contribute" });
  const params = await loadSubmissionSearchParams(searchParams);

  // The table reads this with useQuery, so it must be in the HTML to hydrate cleanly.
  await getQueryClient().prefetchQuery(
    trpc.contribute.submissions.list.queryOptions(toSubmissionListInput(params))
  );

  return (
    <HydrateClient>
      <MySubmissions />
    </HydrateClient>
  );
}
