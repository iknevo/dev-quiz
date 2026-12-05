"use client";

import { useContributeCategories, useSubmissionMutations } from "../hooks/use-contribute";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PixelFrame } from "@/components/common/pixel-frame";
import { CloseIcon, EyeIcon, InfoIcon, PencilIcon, WarningIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { QuestionCard } from "@/features/core/components/question-card";
import { QuestionEditor, questionEditorDefaults } from "@/features/core/components/question-editor";
import { ItemStatusBadge } from "@/features/core/components/submission-badges";
import type { SubmissionItem } from "@/features/core/types/submission.types";
import { useNavigate } from "@/hooks/use-navigate";
import { toastError } from "@/utils/toast-error";

type Mode = "closed" | "preview" | "edit";

/**
 * One proposed question in a submission: its status, the admin's note when
 * it was sent back (or their reason when declined), a preview, and a form to
 * revise it until it's approved or declined.
 */
export function SubmissionItemCard({
  submissionId,
  item,
  index,
  categoryName,
  proposedCategoryName,
  canWithdraw,
}: {
  submissionId: string;
  item: SubmissionItem;
  index: number;
  categoryName: string | null;
  /** Set when the item belongs to the submission's own proposed category. */
  proposedCategoryName: string | null;
  canWithdraw: boolean;
}) {
  const navigate = useNavigate();
  const { data: published } = useContributeCategories();
  const { reviseItem, withdrawItem } = useSubmissionMutations();
  const [mode, setMode] = useState<Mode>(item.status === "changes_requested" ? "edit" : "closed");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const approved = item.status === "approved";
  const declined = item.status === "declined";
  /** Approved and declined items are final: nothing left to revise. */
  const final = approved || declined;
  const inProposed = item.fields.categoryId === null;
  const categories =
    item.fields.categoryId && !published.some((c) => c.id === item.fields.categoryId)
      ? [{ id: item.fields.categoryId, name: categoryName ?? "Current category" }, ...published]
      : published;
  const n = index + 1;

  return (
    <PixelFrame
      title={`#${n} · ${item.kind === "edit" ? "edit" : "new question"}`}
      tone={item.status === "changes_requested" ? "destructive" : approved ? "success" : "default"}
      actions={<ItemStatusBadge status={item.status} />}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="line-clamp-3 font-medium wrap-break-word">{item.fields.prompt}</p>
            <p className="text-muted-foreground text-xs">
              {proposedCategoryName ?? categoryName ?? "—"}
              {item.kind === "edit" && " · changes a live question"}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <Button
              variant={mode === "preview" ? "default" : "ghost"}
              size="sm"
              aria-pressed={mode === "preview"}
              onClick={() => setMode(mode === "preview" ? "closed" : "preview")}
            >
              <EyeIcon />
              Preview
            </Button>
            {!final && (
              <Button
                variant={mode === "edit" ? "default" : "ghost"}
                size="sm"
                aria-pressed={mode === "edit"}
                onClick={() => setMode(mode === "edit" ? "closed" : "edit")}
              >
                <PencilIcon />
                {item.status === "changes_requested" ? "Fix" : "Edit"}
              </Button>
            )}
            {!approved && canWithdraw && (
              <Button variant="ghost" size="sm" onClick={() => setWithdrawOpen(true)}>
                <CloseIcon />
                Withdraw
              </Button>
            )}
          </div>
        </div>

        {item.editedByAdmin && item.status === "approved" && (
          <Alert>
            <InfoIcon />
            <AlertDescription>
              An admin adjusted this question before approving it. Preview shows the version that
              went live.
            </AlertDescription>
          </Alert>
        )}

        {item.note && (item.status === "changes_requested" || declined) && (
          <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>
              <span className="pixel-label block text-xs">
                {declined ? "Why it was declined" : "Admin's note"}
              </span>
              <span className="whitespace-pre-wrap">{item.note}</span>
            </AlertDescription>
          </Alert>
        )}

        {mode === "preview" && (
          <QuestionCard
            title={`question.${item.kind === "edit" ? "proposed" : "preview"}`}
            question={item.fields}
          />
        )}

        {mode === "edit" && !final && (
          <QuestionEditor
            key={item.version}
            defaultValues={questionEditorDefaults(item.fields)}
            categories={categories}
            fixedCategory={inProposed ? (proposedCategoryName ?? "New category") : undefined}
            label={`Revise question ${n}`}
            frameTitle={`question.${n}`}
            submitLabel={item.status === "changes_requested" ? "Resubmit" : "Save changes"}
            onSave={async (values) => {
              try {
                await reviseItem.mutateAsync({ id: submissionId, itemId: item.id, values });
              } catch (error) {
                toastError("Couldn't save the question", error);

                return false;
              }
              toast.add({
                type: "success",
                title: item.status === "changes_requested" ? "Resubmitted" : "Saved",
              });
              setMode("closed");

              return true;
            }}
          />
        )}
      </div>

      <ConfirmDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        title={`Withdraw question ${n}?`}
        description="It's removed from this submission. This can't be undone."
        confirmLabel="Withdraw"
        pending={withdrawItem.isPending}
        onConfirm={() =>
          withdrawItem.mutate(
            { id: submissionId, itemId: item.id },
            {
              onSuccess: ({ deleted }) => {
                setWithdrawOpen(false);
                toast.add({
                  type: "success",
                  title: "Question withdrawn",
                  description: deleted
                    ? "It was the last one, so the submission is gone."
                    : undefined,
                });
                if (deleted) navigate("/contribute");
              },
              onError: (error) => toastError("Couldn't withdraw it", error),
            }
          )
        }
      />
    </PixelFrame>
  );
}
