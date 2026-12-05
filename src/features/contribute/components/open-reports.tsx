"use client";

import { useOpenReports } from "../hooks/use-contribute";
import { reportPageParams } from "../utils/search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { PageHeader } from "@/components/common/page-header";
import { Pager } from "@/components/common/pager";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { REPORT_REASON_LABELS } from "@/features/core/types/report.types";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

/** Open player reports, read-only: a list of questions worth fixing. Admins resolve them. */
export function OpenReports() {
  const [params, setParams] = useQueryStates(reportPageParams);
  const { data, isFetching, isError, refetch } = useOpenReports(Math.max(1, params.page));

  return (
    <>
      <PageHeader
        title="Player reports"
        description="Problems players flagged. Open a question to propose a fix; an admin closes the report."
      />
      <PixelFrame
        title={`reports.open · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">Couldn&apos;t load reports.</p>
        ) : data && data.items.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">No open reports. All clear!</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead className="hidden md:table-cell">Reported</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="max-w-xs whitespace-normal">
                    {report.question ? (
                      <Link
                        href={`/contribute/questions/${report.question.id}`}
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
                  <TableCell className="text-muted-foreground hidden md:table-cell">
                    {dateFormat.format(report.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {data && (
          <Pager
            page={data.page}
            pageCount={data.pageCount}
            onChange={(page) => void setParams({ page })}
          />
        )}
      </PixelFrame>
    </>
  );
}
