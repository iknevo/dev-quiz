import type { Metadata } from "next";

import { ReportsTable } from "@/features/admin/components/reports-table";
import {
  loadReportSearchParams,
  toReportListInput,
} from "@/features/admin/utils/report-search-params";
import { protect } from "@/features/auth/utils/session";
import { HydrateClient, getQueryClient, trpc } from "@/services/trpc/server";

export const metadata: Metadata = { title: "Reports · Admin", robots: { index: false } };

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  await protect({ role: "admin", returnTo: "/admin/reports" });
  const params = await loadReportSearchParams(searchParams);

  // The table reads this with useQuery, so it must be in the HTML (no streaming) to hydrate cleanly.
  await getQueryClient().prefetchQuery(
    trpc.admin.reports.list.queryOptions(toReportListInput(params))
  );

  return (
    <HydrateClient>
      <ReportsTable />
    </HydrateClient>
  );
}
