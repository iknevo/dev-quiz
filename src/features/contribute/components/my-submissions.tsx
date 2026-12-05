"use client";

import { useMySubmissions } from "../hooks/use-contribute";
import { submissionSearchParams, toSubmissionListInput } from "../utils/search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { PageHeader } from "@/components/common/page-header";
import { Pager } from "@/components/common/pager";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { SegmentedControl } from "@/components/common/segmented-control";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  SubmissionKindBadge,
  SubmissionStatusBadge,
} from "@/features/core/components/submission-badges";
import {
  SUBMISSION_STATUSES,
  SUBMISSION_STATUS_LABELS,
  type SubmissionStatus,
} from "@/features/core/types/submission.types";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const FILTERS = [
  { value: "all", label: "All" },
  ...SUBMISSION_STATUSES.map((s) => ({ value: s, label: SUBMISSION_STATUS_LABELS[s] })),
] as const;

/** Everything the contributor sent, with where each batch stands. */
export function MySubmissions() {
  const [params, setParams] = useQueryStates(submissionSearchParams);
  const { data, isFetching, isError, refetch } = useMySubmissions(toSubmissionListInput(params));

  return (
    <>
      <PageHeader
        title="My submissions"
        description="Questions, edits and categories you proposed. An admin approves each one before players see it."
        actions={
          <>
            <Link href="/contribute/import" className={buttonVariants({ variant: "outline" })}>
              Import JSON
            </Link>
            <Link href="/contribute/new" className={buttonVariants()}>
              New question
            </Link>
          </>
        }
      />

      <SegmentedControl<SubmissionStatus | "all">
        legend="Show"
        name="submission-status"
        selectOnMobile
        value={params.status ?? "all"}
        onChange={(status) => void setParams({ status: status === "all" ? null : status, page: 1 })}
        options={FILTERS}
      />

      <PixelFrame
        title={`submissions · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">
            Couldn&apos;t load your submissions.
          </p>
        ) : data && data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground">
              {params.status ? "Nothing here." : "You haven't proposed anything yet."}
            </p>
            {!params.status && (
              <Link href="/contribute/new" className={buttonVariants()}>
                Write your first question
              </Link>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Submission</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden text-right md:table-cell">Questions</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="max-w-md whitespace-normal">
                    <Link
                      href={`/contribute/submissions/${s.id}`}
                      className="flex flex-col gap-1 underline-offset-4 hover:underline"
                    >
                      <span className="line-clamp-2">{s.label}</span>
                      <SubmissionKindBadge kind={s.kind} />
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={s.status} />
                  </TableCell>
                  <TableCell className="hidden text-right text-sm tabular-nums md:table-cell">
                    {s.counts.approved}/{s.counts.total} approved
                    {s.counts.changes_requested > 0 && (
                      <span className="text-destructive-strong block">
                        {s.counts.changes_requested} sent back
                      </span>
                    )}
                    {s.counts.declined > 0 && (
                      <span className="text-muted-foreground block">
                        {s.counts.declined} declined
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">
                    {dateFormat.format(s.updatedAt)}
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
