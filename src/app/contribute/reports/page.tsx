import type { Metadata } from "next";

import { protect } from "@/features/auth/utils/session";
import { OpenReports } from "@/features/contribute/components/open-reports";
import { loadReportPageParams } from "@/features/contribute/utils/search-params";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Reports · Contribute", robots: { index: false } };

export default async function ContributeReportsPage({
  searchParams,
}: PageProps<"/contribute/reports">) {
  await protect({ role: "contributor", returnTo: "/contribute/reports" });
  const { page } = await loadReportPageParams(searchParams);

  await getQueryClient().prefetchQuery(
    trpc.contribute.reports.queryOptions({ page: Math.max(1, page) })
  );

  return (
    <HydrateClient>
      <OpenReports />
    </HydrateClient>
  );
}
