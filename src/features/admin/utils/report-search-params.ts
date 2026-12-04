import { createLoader, parseAsInteger, parseAsStringLiteral } from "nuqs/server";

import { REPORT_STATUSES, type ReportStatus } from "@/features/core/types/report.types";

/** URL state of the reports inbox. Shared by the page (prefetch) and the table. */
export const reportSearchParams = {
  status: parseAsStringLiteral(REPORT_STATUSES).withDefault("open"),
  page: parseAsInteger.withDefault(1),
};

export const loadReportSearchParams = createLoader(reportSearchParams);

/** The exact `admin.reports.list` input, so the server prefetch and the client share a cache key. */
export function toReportListInput(params: { status: ReportStatus; page: number }) {
  return { status: params.status, page: Math.max(1, params.page) };
}
