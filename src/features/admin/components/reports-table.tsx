"use client";

import { useReportList, useSetReportStatus } from "../hooks/use-admin-reports";
import { reportSearchParams, toReportListInput } from "../utils/report-search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { SegmentedControl } from "@/components/common/segmented-control";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ReloadIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

import {
  REPORT_REASON_LABELS,
  REPORT_STATUSES,
  type ReportStatus,
} from "@/features/core/types/report.types";
import { toastError } from "@/utils/toast-error";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Open",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

/** The inbox of players' question reports. */
export function ReportsTable() {
  const [params, setParams] = useQueryStates(reportSearchParams);
  const { data, isFetching, isError, refetch } = useReportList(toReportListInput(params));
  const setStatus = useSetReportStatus();

  const update = (id: string, status: ReportStatus) =>
    setStatus.mutate(
      { ids: [id], status },
      {
        onSuccess: () =>
          toast.add({
            type: "success",
            title: status === "open" ? "Report reopened" : `Report ${status}`,
          }),
        onError: (error) => toastError("Couldn't update the report", error),
      }
    );

  return (
    <>
      <PageHeader
        title="Reports"
        description="Problems players flagged on questions. Fix the question, then resolve the report."
      />

      <SegmentedControl<ReportStatus>
        legend="Show"
        name="report-status"
        value={params.status}
        onChange={(status) => void setParams({ status, page: 1 })}
        options={REPORT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
      />

      <PixelFrame
        title={`reports.${params.status} · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">Couldn&apos;t load reports.</p>
        ) : data && data.items.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">
            {params.status === "open" ? "No open reports. All clear!" : "Nothing here yet."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead className="hidden md:table-cell">Reported by</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="max-w-xs whitespace-normal">
                    {report.question ? (
                      <Link
                        href={`/admin/questions/${report.question.id}`}
                        className="flex flex-col underline-offset-4 hover:underline"
                      >
                        <span className="line-clamp-2">{report.question.prompt}</span>
                        <span className="text-muted-foreground text-xs">
                          {report.question.category}
                        </span>
                      </Link>
                    ) : (
                      <span className="text-muted-foreground italic">Deleted question</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs whitespace-normal">
                    <Badge variant={report.reason === "wrong_answer" ? "destructive" : "secondary"}>
                      {REPORT_REASON_LABELS[report.reason]}
                    </Badge>
                    {report.note && <p className="mt-1 text-sm wrap-break-word">{report.note}</p>}
                  </TableCell>
                  <TableCell className="hidden whitespace-normal md:table-cell">
                    {report.reporter ? (
                      <Link
                        href={`/admin/users/${report.reporter.id}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {report.reporter.name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Unknown</span>
                    )}
                    <span className="text-muted-foreground block text-xs">
                      {dateFormat.format(report.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {report.status === "open" ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={setStatus.isPending}
                            onClick={() => update(report.id, "resolved")}
                          >
                            <CheckIcon />
                            Resolve
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={setStatus.isPending}
                            onClick={() => update(report.id, "dismissed")}
                          >
                            <CloseIcon />
                            Dismiss
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={setStatus.isPending}
                          onClick={() => update(report.id, "open")}
                        >
                          <ReloadIcon />
                          Reopen
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {data && data.pageCount > 1 && (
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={data.page <= 1}
              onClick={() => void setParams({ page: data.page - 1 })}
            >
              <ChevronLeftIcon />
            </Button>
            <span className="pixel-label text-xs">
              Page {data.page} / {data.pageCount}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={data.page >= data.pageCount}
              onClick={() => void setParams({ page: data.page + 1 })}
            >
              <ChevronRightIcon />
            </Button>
          </nav>
        )}
      </PixelFrame>
    </>
  );
}
