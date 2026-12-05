import {
  ITEM_STATUS_LABELS,
  type ItemStatus,
  SUBMISSION_STATUS_LABELS,
  type SubmissionKind,
  type SubmissionStatus,
} from "../types/submission.types";

import { Badge } from "@/components/ui/badge";

const STATUS_VARIANT = {
  draft: "outline",
  pending: "secondary",
  changes_requested: "destructive",
  approved: "success",
  declined: "outline",
} as const;

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{SUBMISSION_STATUS_LABELS[status]}</Badge>;
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{ITEM_STATUS_LABELS[status]}</Badge>;
}

const KIND_LABELS: Record<SubmissionKind, string> = {
  question: "New question",
  edit: "Edit",
  import: "Import",
  category: "New category",
};

export function SubmissionKindBadge({ kind }: { kind: SubmissionKind }) {
  return <Badge variant="outline">{KIND_LABELS[kind]}</Badge>;
}
