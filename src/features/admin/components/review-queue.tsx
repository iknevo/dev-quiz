"use client";

import { useReviewQueue } from "../hooks/use-admin-review";
import {
  REVIEW_FILTERS,
  reviewSearchParams,
  toReviewListInput,
} from "../utils/review-search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { PageHeader } from "@/components/common/page-header";
import { Pager } from "@/components/common/pager";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { SegmentedControl } from "@/components/common/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { SubmissionKindBadge } from "@/features/core/components/submission-badges";
import { SUBMISSION_STATUS_LABELS } from "@/features/core/types/submission.types";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function age(date: Date | null) {
  if (!date) return "—";

  const hours = Math.round((date.getTime() - Date.now()) / 3_600_000);

  return Math.abs(hours) < 24 ? relative.format(hours, "hour") : dateFormat.format(date);
}

/** Contributors' submissions. Pending ones come oldest first: it's a queue. */
export function ReviewQueue() {
  const [params, setParams] = useQueryStates(reviewSearchParams);
  const { data, isFetching, isError, refetch } = useReviewQueue(toReviewListInput(params));

  return (
    <>
      <PageHeader
        title="Review"
        description="What contributors proposed. Nothing goes live until you approve it."
      />

      <SegmentedControl
        legend="Show"
        name="review-status"
        selectOnMobile
        value={params.status}
        onChange={(status) => void setParams({ status, page: 1 })}
        options={REVIEW_FILTERS.map((s) => ({
          value: s,
          label: s === "changes_requested" ? "Sent back" : SUBMISSION_STATUS_LABELS[s],
        }))}
      />

      <PixelFrame
        title={`review.${params.status} · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">Couldn&apos;t load the queue.</p>
        ) : data && data.items.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">
            {params.status === "pending" ? "Nothing waiting. All caught up!" : "Nothing here."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Submission</TableHead>
                <TableHead className="hidden md:table-cell">Contributor</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="max-w-md whitespace-normal">
                    <Link
                      href={`/admin/review/${s.id}`}
                      className="flex flex-col gap-1 underline-offset-4 hover:underline"
                    >
                      <span className="line-clamp-2">{s.label}</span>
                      <SubmissionKindBadge kind={s.kind} />
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {s.author && ObjectIdLike.test(s.author.id) ? (
                      <Link
                        href={`/admin/users/${s.author.id}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {s.author.name}
                      </Link>
                    ) : (
                      (s.author?.name ?? "—")
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {s.counts.pending > 0 && (
                      <span className="block">{s.counts.pending} to review</span>
                    )}
                    <span className="text-muted-foreground block">
                      {s.counts.approved}/{s.counts.total} approved
                      {s.counts.declined > 0 && ` · ${s.counts.declined} declined`}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden text-right lg:table-cell">
                    {age(s.submittedAt)}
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

const ObjectIdLike = /^[a-f\d]{24}$/i;
