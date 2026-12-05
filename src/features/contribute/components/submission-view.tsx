"use client";

import { useMySubmission, useSubmissionMutations } from "../hooks/use-contribute";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import {
  InfoIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
  WarningIcon,
} from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { ProposedCategoryForm } from "./proposed-category-form";
import { SubmissionItemCard } from "./submission-item-card";
import { CategoryIcon } from "@/features/core/components/category-icon";
import { JsonImport } from "@/features/core/components/json-import";
import { QuestionEditor, questionEditorDefaults } from "@/features/core/components/question-editor";
import {
  ItemStatusBadge,
  SubmissionKindBadge,
  SubmissionStatusBadge,
} from "@/features/core/components/submission-badges";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";
import { toastError } from "@/utils/toast-error";

const dateTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

/** One submission as its contributor sees it: status, notes, and everything they can still change. */
export function SubmissionView({ id }: { id: string }) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const { data: s } = useMySubmission(id);
  const m = useSubmissionMutations();
  const [editingCategory, setEditingCategory] = useState(false);
  const [adding, setAdding] = useState<"form" | "json" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isDraft = s.status === "draft";
  const anyApproved = s.counts.approved > 0 || s.category?.status === "approved";
  const proposedName = s.category?.fields.name ?? null;

  const submit = () =>
    m.submitDraft.mutate(
      { id },
      {
        onSuccess: () => {
          play("finish");
          toast.add({
            type: "success",
            title: "Sent for review",
            description: "An admin will approve it or send it back with a note.",
          });
        },
        onError: (error) => toastError("Couldn't submit", error),
      }
    );

  return (
    <>
      <PageHeader
        title={isDraft ? `Draft: ${proposedName}` : s.label}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <SubmissionKindBadge kind={s.kind} />
            <SubmissionStatusBadge status={s.status} />
            {s.submittedAt && <span>Submitted {dateTime.format(s.submittedAt)}</span>}
          </span>
        }
        actions={
          <>
            {!anyApproved && (
              <Button variant="ghost" onClick={() => setDeleteOpen(true)}>
                <TrashIcon />
                {isDraft ? "Discard draft" : "Delete"}
              </Button>
            )}
            {isDraft && (
              <Button disabled={s.items.length === 0 || m.submitDraft.isPending} onClick={submit}>
                Submit for review
              </Button>
            )}
          </>
        }
      />

      {isDraft ? (
        <Alert>
          <InfoIcon />
          <AlertDescription>
            Only you can see this draft. Add its questions, then submit the category and its
            questions together.
          </AlertDescription>
        </Alert>
      ) : s.status === "changes_requested" ? (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertDescription>
            An admin sent part of this back. Read the notes below, fix those parts and resubmit.
          </AlertDescription>
        </Alert>
      ) : s.status === "declined" ? (
        <Alert>
          <InfoIcon />
          <AlertDescription>
            An admin declined this submission, so none of it goes live. Their reasons are below.
          </AlertDescription>
        </Alert>
      ) : null}

      {s.category && (
        <PixelFrame
          title="category.proposed"
          tone={s.category.status === "changes_requested" ? "destructive" : undefined}
          actions={!isDraft && <ItemStatusBadge status={s.category.status} />}
        >
          {editingCategory ? (
            <ProposedCategoryForm
              key={s.category.version}
              category={s.category.fields}
              submitLabel={s.category.status === "changes_requested" ? "Resubmit" : "Save"}
              onCancel={() => setEditingCategory(false)}
              onSave={async (values) => {
                try {
                  await m.reviseCategory.mutateAsync({ id, values });
                  setEditingCategory(false);
                  toast.add({ type: "success", title: "Category saved" });
                } catch (error) {
                  toastError("Couldn't save the category", error);
                }
              }}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <CategoryIcon icon={s.category.fields.icon} color={s.category.fields.color} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{s.category.fields.name}</span>
                  <span className="text-muted-foreground font-mono text-xs">
                    /play/{s.category.fields.slug} · {s.category.trackName ?? "no track"}
                  </span>
                  {s.category.fields.description && (
                    <span className="text-sm">{s.category.fields.description}</span>
                  )}
                </div>
                {s.category.status !== "approved" && s.category.status !== "declined" && (
                  <Button variant="ghost" size="sm" onClick={() => setEditingCategory(true)}>
                    <PencilIcon />
                    {s.category.status === "changes_requested" ? "Fix" : "Edit"}
                  </Button>
                )}
              </div>
              {s.category.note &&
                (s.category.status === "changes_requested" || s.category.status === "declined") && (
                  <Alert variant="destructive">
                    <WarningIcon />
                    <AlertDescription>
                      <span className="pixel-label block text-xs">
                        {s.category.status === "declined" ? "Why it was declined" : "Admin's note"}
                      </span>
                      <span className="whitespace-pre-wrap">{s.category.note}</span>
                    </AlertDescription>
                  </Alert>
                )}
            </div>
          )}
        </PixelFrame>
      )}

      <section aria-label="Questions" className="flex flex-col gap-4">
        {s.items.length === 0 && (
          <p className="text-muted-foreground border-border border-2 border-dashed py-8 text-center">
            No questions yet.
          </p>
        )}
        {s.items.map((item, index) => (
          <SubmissionItemCard
            key={item.id}
            submissionId={id}
            item={item}
            index={index}
            categoryName={
              item.fields.categoryId ? (s.categoryNames[item.fields.categoryId] ?? null) : null
            }
            proposedCategoryName={item.fields.categoryId === null ? proposedName : null}
            // A submitted category keeps at least one question; drop the whole thing instead.
            canWithdraw={isDraft || !s.category || s.items.length > 1}
          />
        ))}
      </section>

      {isDraft && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={adding === "form" ? "default" : "outline"}
              aria-pressed={adding === "form"}
              onClick={() => setAdding(adding === "form" ? null : "form")}
            >
              <PlusIcon />
              Add a question
            </Button>
            <Button
              variant={adding === "json" ? "default" : "outline"}
              aria-pressed={adding === "json"}
              onClick={() => setAdding(adding === "json" ? null : "json")}
            >
              <UploadIcon />
              Import JSON
            </Button>
          </div>

          {adding === "form" && (
            <QuestionEditor
              defaultValues={questionEditorDefaults(null, null)}
              categories={[]}
              fixedCategory={proposedName ?? "New category"}
              label="Add a question"
              frameTitle="question.new"
              submitLabel="Add and close"
              addAnotherLabel="Add and write another"
              onSave={async (values, mode) => {
                try {
                  await m.addDraftQuestion.mutateAsync({ id, values });
                } catch (error) {
                  toastError("Couldn't add the question", error);

                  return false;
                }
                toast.add({ type: "success", title: "Question added" });
                if (mode === "close") setAdding(null);

                return true;
              }}
            />
          )}

          {adding === "json" && (
            <JsonImport
              hint="Every row goes into this category: a row's own category is ignored."
              check={(file) => m.draftImportPreview.mutateAsync({ id, file })}
              footer={({ file, preview }) => (
                <div className="flex justify-end">
                  <Button
                    disabled={preview.counts.valid === 0 || m.draftImport.isPending}
                    onClick={() =>
                      m.draftImport.mutate(
                        { id, file },
                        {
                          onSuccess: ({ added }) => {
                            toast.add({ type: "success", title: `Added ${added} question(s)` });
                            setAdding(null);
                          },
                          onError: (error) => toastError("Couldn't import", error),
                        }
                      )
                    }
                  >
                    Add {preview.counts.valid} valid question(s)
                  </Button>
                </div>
              )}
            />
          )}
        </div>
      )}

      {s.history.length > 0 && (
        <PixelFrame title="history">
          <ol className="flex flex-col gap-1 text-sm">
            {s.history.map((entry, i) => (
              <li key={i} className="flex flex-wrap gap-x-3">
                <span className="text-muted-foreground tabular-nums">
                  {dateTime.format(entry.at)}
                </span>
                <span>
                  {entry.action === "reviewed" ? "Reviewed: " : ""}
                  {entry.summary}
                </span>
              </li>
            ))}
          </ol>
        </PixelFrame>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={isDraft ? "Discard this draft?" : "Delete this submission?"}
        description="Everything in it is removed. This can't be undone."
        confirmLabel={isDraft ? "Discard" : "Delete"}
        pending={m.remove.isPending}
        onConfirm={() =>
          m.remove.mutate(
            { id },
            {
              onSuccess: () => {
                setDeleteOpen(false);
                toast.add({ type: "success", title: isDraft ? "Draft discarded" : "Deleted" });
                navigate("/contribute");
              },
              onError: (error) => toastError("Couldn't delete it", error),
            }
          )
        }
      />
    </>
  );
}
