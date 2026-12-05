"use client";

import { useAdminCategories } from "../hooks/use-admin-categories";
import { useDecide, useReview } from "../hooks/use-admin-review";
import { cn } from "cn";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Kbd } from "@/components/common/kbd";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  InfoIcon,
  PencilIcon,
  SendBackIcon,
  WarningIcon,
} from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import { QuestionDiff } from "./question-diff";
import { CategoryIcon } from "@/features/core/components/category-icon";
import { QuestionCard } from "@/features/core/components/question-card";
import {
  QuestionEditor,
  type QuestionEditorValues,
  questionEditorDefaults,
} from "@/features/core/components/question-editor";
import {
  ItemStatusBadge,
  SubmissionKindBadge,
  SubmissionStatusBadge,
} from "@/features/core/components/submission-badges";
import type {
  Decision as DecisionKind,
  ItemStatus,
  ProposedFields,
  ReviewDetail as Review,
} from "@/features/core/types/submission.types";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";
import { toastError } from "@/utils/toast-error";

type Decision = {
  decision: DecisionKind;
  note: string;
  /** The admin's own version, approved in place of the contributor's. */
  fields?: QuestionEditorValues;
};

/** Editor values in the stored shape, for the preview and the diff. */
const asProposed = (values: QuestionEditorValues): ProposedFields => ({
  categoryId: values.categoryId,
  type: values.type,
  prompt: values.prompt,
  code: values.code ?? null,
  options: values.options,
  correctOptionIds: values.correctOptionIds,
  explanation: values.explanation,
  difficulty: values.difficulty,
  tags: values.tags,
  references: values.references,
});

/** "category" or an item id. */
type EntryKey = string;

type Entry = {
  key: EntryKey;
  label: string;
  status: ItemStatus;
  version: number;
};

const CATEGORY = "category";

const MARKER = { approve: "✓", changes: "✎", decline: "✕" } as const satisfies Record<
  DecisionKind,
  string
>;

const STATUS_MARKER: Record<ItemStatus, string> = {
  pending: "●",
  changes_requested: "✎",
  approved: "✓",
  declined: "✕",
};

const MARKED_LABEL: Record<DecisionKind, string> = {
  approve: "approve",
  changes: "send back",
  decline: "decline",
};

/** The note box for a decision that needs one. */
const NOTE_COPY = {
  changes: {
    title: "send back",
    label: "Note for the contributor",
    placeholder: "What should they change?",
  },
  decline: {
    title: "decline",
    label: "Reason for declining",
    placeholder: "Why won't this go in? The contributor sees this, and can't revise it.",
  },
} as const;

function entriesOf(review: Review): Entry[] {
  return [
    ...(review.category
      ? [
          {
            key: CATEGORY,
            label: `Category: ${review.category.fields.name}`,
            status: review.category.status,
            version: review.category.version,
          },
        ]
      : []),
    ...review.items.map((item, i) => ({
      key: item.id,
      label: `${i + 1}. ${item.fields.prompt}`,
      status: item.status,
      version: item.version,
    })),
  ];
}

/**
 * One submission, reviewed item by item. Decisions stay on this screen until
 * "Apply decisions" sends them together: approved items go live at once (in
 * one transaction), sent-back items return to the contributor with the note,
 * and declined items are closed for good with the reason.
 */
export function ReviewDetail({ id }: { id: string }) {
  const navigate = useNavigate();
  const { play } = useSfx();
  const { data: review } = useReview(id);
  const decide = useDecide();
  const entries = entriesOf(review);
  const firstOpen = Math.max(
    0,
    entries.findIndex((e) => e.status === "pending")
  );
  const [selected, setSelected] = useState(firstOpen);
  const [decisions, setDecisions] = useState<Record<EntryKey, Decision>>({});
  const [editing, setEditing] = useState<EntryKey | null>(null);
  const { data: categories } = useAdminCategories();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const current = entries[Math.min(selected, entries.length - 1)];
  const pendingEntries = entries.filter((e) => e.status === "pending");
  const decided = pendingEntries.filter((e) => decisions[e.key]);
  const countOf = (kind: DecisionKind) =>
    decided.filter((e) => decisions[e.key].decision === kind).length;
  const editedCount = decided.filter((e) => decisions[e.key].fields).length;
  const missingNotes = decided.filter(
    (e) => decisions[e.key].decision !== "approve" && !decisions[e.key].note.trim()
  );
  const categoryWillBeLive =
    review.category?.status === "approved" || decisions[CATEGORY]?.decision === "approve";
  const categoryDeclined = decisions[CATEGORY]?.decision === "decline";

  const setDecision = (key: EntryKey, decision: Decision["decision"] | null) =>
    setDecisions((all) => {
      const next = { ...all };

      if (decision) next[key] = { decision, note: all[key]?.note ?? "" };
      else delete next[key];

      return next;
    });

  const move = (step: number) => {
    setEditing(null);
    setSelected((i) => Math.min(entries.length - 1, Math.max(0, i + step)));
  };

  const currentItem = review.items.find((i) => i.id === current?.key) ?? null;
  const canEdit = current?.status === "pending" && currentItem !== null;
  // An edit written against an older live version can only go in as the admin's merge.
  const staleEdit = Boolean(currentItem?.changedSince);

  // j/k move, a approves, e edits, c sends back, d declines (c and d focus the note).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;

      if (target?.closest("input, textarea, select, [role=dialog]")) return;

      const key = event.key.toLowerCase();

      if (key === "j" || key === "arrowdown") {
        event.preventDefault();
        move(1);
      } else if (key === "k" || key === "arrowup") {
        event.preventDefault();
        move(-1);
      } else if (current?.status === "pending" && !staleEdit && key === "a") {
        event.preventDefault();
        setDecision(current.key, "approve");
        move(1);
      } else if (canEdit && key === "e") {
        event.preventDefault();
        setEditing(current.key);
      } else if (current?.status === "pending" && (key === "c" || key === "d")) {
        event.preventDefault();
        setEditing(null);
        setDecision(current.key, key === "c" ? "changes" : "decline");
        requestAnimationFrame(() => noteRef.current?.focus());
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  });

  const apply = () => {
    const versionOf = new Map(entries.map((e) => [e.key, e.version]));
    const toInput = (key: EntryKey) => ({
      decision: decisions[key].decision,
      note: decisions[key].decision === "approve" ? "" : decisions[key].note.trim(),
      version: versionOf.get(key)!,
    });
    const fieldsOf = (key: EntryKey) => {
      const fields = decisions[key].decision === "approve" ? decisions[key].fields : undefined;

      return fields ? { fields } : {};
    };

    decide.mutate(
      {
        id,
        category: decisions[CATEGORY] && review.category ? toInput(CATEGORY) : null,
        items: decided
          .filter((e) => e.key !== CATEGORY)
          .map((e) => ({ itemId: e.key, ...toInput(e.key), ...fieldsOf(e.key) })),
      },
      {
        onSuccess: (result) => {
          play(result.approved > 0 ? "finish" : "correct");
          toast.add({
            type: "success",
            title: "Decisions applied",
            description: [
              result.approved && `${result.approved} live`,
              result.sentBack && `${result.sentBack} sent back`,
              result.declined && `${result.declined} declined`,
            ]
              .filter(Boolean)
              .join(" · "),
          });
          setDecisions({});
          setEditing(null);
          if (result.status !== "pending") navigate("/admin/review");
        },
        onError: (error) => toastError("Couldn't apply the decisions", error),
      }
    );
  };

  const categoryName = (categoryId: string | null) =>
    categoryId === null
      ? `${review.category?.fields.name ?? "New category"} (proposed)`
      : (review.categoryNames[categoryId] ?? "Unknown category");

  const decision = current ? decisions[current.key] : undefined;
  const isPending = current?.status === "pending";

  return (
    <>
      <PageHeader
        title={review.label}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <SubmissionKindBadge kind={review.kind} />
            <SubmissionStatusBadge status={review.status} />
            <span>by {review.author?.name ?? "—"}</span>
            <span className="hidden items-center gap-1 text-xs lg:inline-flex">
              · Keys: <Kbd>J</Kbd>/<Kbd>K</Kbd> move <Kbd>A</Kbd> approve <Kbd>E</Kbd> edit{" "}
              <Kbd>C</Kbd> send back <Kbd>D</Kbd> decline
            </span>
          </span>
        }
        actions={
          <Link href="/admin/review" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeftIcon />
            Queue
          </Link>
        }
      />

      {entries.length > 1 && (
        <nav aria-label="Items" className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous item"
            disabled={selected <= 0}
            onClick={() => move(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <ol className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            {entries.map((entry, i) => {
              const marked = decisions[entry.key]?.decision;

              return (
                <li key={entry.key} className="shrink-0">
                  <button
                    type="button"
                    aria-current={i === selected ? "true" : undefined}
                    title={entry.label}
                    onClick={() => {
                      setEditing(null);
                      setSelected(i);
                    }}
                    className={cn(
                      "flex h-10 max-w-56 items-center gap-2 border-2 px-3 text-left text-sm outline-offset-2",
                      i === selected
                        ? "border-pixel-shadow bg-primary text-primary-foreground pixel-shadow-sm"
                        : "border-border hover:bg-muted"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pixel-label shrink-0",
                        marked === "approve" && "text-success-strong",
                        marked === "changes" && "text-destructive-strong",
                        marked === "decline" && "text-destructive-strong",
                        i === selected && "text-current"
                      )}
                    >
                      {marked ? MARKER[marked] : STATUS_MARKER[entry.status]}
                    </span>
                    <span className="truncate">{entry.label}</span>
                    {decisions[entry.key]?.fields && (
                      <span className="pixel-label shrink-0 text-[10px]">edited</span>
                    )}
                    <span className="sr-only">
                      , {marked ? `marked ${MARKED_LABEL[marked]}` : entry.status}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next item"
            disabled={selected >= entries.length - 1}
            onClick={() => move(1)}
          >
            <ChevronRightIcon />
          </Button>
        </nav>
      )}

      <section aria-label="Current item" className="flex min-w-0 flex-col gap-4">
        {!isPending && current && (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <ItemStatusBadge status={current.status} />
            {current.status === "approved"
              ? "Already live."
              : current.status === "declined"
                ? "Declined. The contributor can't revise it."
                : "Waiting for the contributor to revise it."}
          </p>
        )}

        {decision && decision.decision !== "approve" && editing !== current?.key && (
          <PixelFrame title={NOTE_COPY[decision.decision].title} tone="destructive">
            <Field>
              <FieldLabel htmlFor="review-note">{NOTE_COPY[decision.decision].label}</FieldLabel>
              <Textarea
                id="review-note"
                ref={noteRef}
                rows={3}
                maxLength={1000}
                placeholder={NOTE_COPY[decision.decision].placeholder}
                value={decision.note}
                onChange={(event) =>
                  setDecisions((all) => ({
                    ...all,
                    [current!.key]: { decision: decision.decision, note: event.target.value },
                  }))
                }
              />
            </Field>
            {current?.key === CATEGORY && decision.decision === "decline" && (
              <p className="text-muted-foreground mt-2 text-sm">
                Its questions that aren&apos;t live are declined with it, with this reason.
              </p>
            )}
          </PixelFrame>
        )}

        {decision?.fields && editing !== current?.key && (
          <Alert>
            <InfoIcon />
            <AlertDescription className="flex flex-wrap items-center gap-x-3">
              Approving your edited version. The contributor sees that an admin changed it.
              <Button
                variant="link"
                size="sm"
                className="h-auto px-0"
                onClick={() =>
                  setDecisions((all) => ({
                    ...all,
                    [current!.key]: { decision: "approve", note: "" },
                  }))
                }
              >
                Use theirs instead
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {editing === current?.key && currentItem ? (
          <QuestionEditor
            key={current.key}
            defaultValues={questionEditorDefaults(decision?.fields ?? currentItem.fields)}
            categories={categories}
            fixedCategory={currentItem.fields.categoryId === null ? categoryName(null) : undefined}
            label="Edit question before approving"
            frameTitle="question.your-version"
            submitLabel="Approve my version"
            onCancel={() => setEditing(null)}
            onSave={async (values) => {
              setDecisions((all) => ({
                ...all,
                [current.key]: { decision: "approve", note: "", fields: values },
              }));
              setEditing(null);

              return true;
            }}
          />
        ) : current?.key === CATEGORY && review.category ? (
          <CategoryPanel review={review} />
        ) : (
          current && (
            <ItemPanel
              review={review}
              itemId={current.key}
              edited={decision?.fields}
              categoryName={categoryName}
              categoryWillBeLive={categoryWillBeLive}
              categoryDeclined={categoryDeclined}
            />
          )
        )}
      </section>

      {/* Always in reach: this item's decision on the left, the whole batch on the right. */}
      <div className="bg-background border-border sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t-2 px-4 py-3 xl:flex-row xl:items-center">
        {isPending && current ? (
          <div
            className="flex flex-wrap items-center gap-2 xl:shrink-0 xl:flex-nowrap"
            role="group"
            aria-label="Decision"
          >
            <span className="pixel-label text-muted-foreground mr-1 text-xs">
              {entries.length > 1 ? `Item ${selected + 1} / ${entries.length}` : "Decision"}
            </span>
            <Button
              size="sm"
              variant={decision?.decision === "approve" && !decision.fields ? "default" : "outline"}
              aria-pressed={decision?.decision === "approve" && !decision.fields}
              disabled={staleEdit}
              title={
                staleEdit ? "The live question changed since: edit and approve to merge" : undefined
              }
              onClick={() => {
                const on = !(decision?.decision === "approve" && !decision.fields);

                setEditing(null);
                setDecision(current.key, on ? "approve" : null);
                if (on) move(1);
              }}
            >
              <CheckIcon />
              Approve
            </Button>
            {canEdit && (
              <Button
                size="sm"
                variant={editing === current.key || decision?.fields ? "default" : "outline"}
                aria-pressed={editing === current.key}
                onClick={() => setEditing(editing === current.key ? null : current.key)}
              >
                <PencilIcon />
                {decision?.fields ? "Edit my version" : "Edit and approve"}
              </Button>
            )}
            <Button
              size="sm"
              variant={decision?.decision === "changes" ? "destructive" : "outline"}
              aria-pressed={decision?.decision === "changes"}
              onClick={() => {
                const on = decision?.decision !== "changes";

                setEditing(null);
                setDecision(current.key, on ? "changes" : null);
                if (on) requestAnimationFrame(() => noteRef.current?.focus());
              }}
            >
              <SendBackIcon />
              Request changes
            </Button>
            <Button
              size="sm"
              variant={decision?.decision === "decline" ? "destructive" : "outline"}
              aria-pressed={decision?.decision === "decline"}
              onClick={() => {
                const on = decision?.decision !== "decline";

                setEditing(null);
                setDecision(current.key, on ? "decline" : null);
                if (on) requestAnimationFrame(() => noteRef.current?.focus());
              }}
            >
              <CloseIcon />
              Decline
            </Button>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">Nothing to decide on this item.</span>
        )}

        {pendingEntries.length > 0 && (
          // Wide screens: the status sits above the button, so the row never wraps.
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 xl:ml-auto xl:min-w-0 xl:flex-col xl:items-end">
            <span className="text-muted-foreground text-sm xl:text-right" aria-live="polite">
              {decided.length} of {pendingEntries.length} decided
              {editedCount > 0 && ` · ${editedCount} edited`}
              {missingNotes.length > 0 && " · add a note to each item you send back or decline"}
            </span>
            <Button
              className="shrink-0"
              disabled={decided.length === 0 || missingNotes.length > 0 || decide.isPending}
              onClick={apply}
            >
              Apply decisions ({countOf("approve")} ✓, {countOf("changes")} ✎, {countOf("decline")}{" "}
              ✕)
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

function CategoryPanel({ review }: { review: Review }) {
  const category = review.category!;

  return (
    <PixelFrame title="category.proposed" actions={<ItemStatusBadge status={category.status} />}>
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <CategoryIcon icon={category.fields.icon} color={category.fields.color} size="lg" />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-lg font-medium">{category.fields.name}</span>
            <span className="text-muted-foreground font-mono text-xs">
              /play/{category.fields.slug}
            </span>
            <span className="text-muted-foreground text-sm">
              Track: {category.trackName ?? "deleted: send it back"}
            </span>
            {category.fields.description && <p>{category.fields.description}</p>}
          </div>
        </div>
        {review.slugTaken && (
          <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>
              The slug “{category.fields.slug}” is taken now. Send the category back.
            </AlertDescription>
          </Alert>
        )}
        <ReviewNote status={category.status} note={category.note} />
        <p className="text-muted-foreground text-sm">
          Approving creates the category. It goes live with its first approved question. Declining
          it declines its questions that aren&apos;t live too.
        </p>
      </div>
    </PixelFrame>
  );
}

/** What the admin wrote when they sent it back or declined it. */
function ReviewNote({ status, note }: { status: ItemStatus; note: string | null }) {
  if (!note || (status !== "changes_requested" && status !== "declined")) return null;

  return (
    <Alert>
      {status === "declined" ? <CloseIcon /> : <PencilIcon />}
      <AlertDescription>
        <span className="pixel-label block text-xs">
          {status === "declined" ? "Why it was declined" : "Your note"}
        </span>
        <span className="whitespace-pre-wrap">{note}</span>
      </AlertDescription>
    </Alert>
  );
}

function ItemPanel({
  review,
  itemId,
  edited,
  categoryName,
  categoryWillBeLive,
  categoryDeclined,
}: {
  review: Review;
  itemId: string;
  /** The admin's own version, shown in place of the proposal. */
  edited?: QuestionEditorValues;
  categoryName: (id: string | null) => string;
  categoryWillBeLive: boolean;
  /** The admin marked the proposed category "decline" on this screen. */
  categoryDeclined: boolean;
}) {
  const item = review.items.find((i) => i.id === itemId);

  if (!item) return null;

  const fields = edited ? asProposed(edited) : item.fields;
  const proposedTitle = edited ? "question.your-version" : "question.proposed";

  const warnings = [
    item.targetMissing && "The question this edit changes was deleted. Send it back.",
    item.duplicate === "bank" && "A question with the same prompt and code is already in the bank.",
    item.duplicate === "pending" && "Another open submission has the same prompt and code.",
    item.status === "pending" &&
      item.changedSince &&
      `The live question changed after this edit was proposed (${item.changedSince.toLocaleString("en")}). Approving it as is would undo those changes, so use "Edit and approve" to merge them, or send it back.`,
    item.answerKeyChanged &&
      "This edit changes the correct answer. Past answers keep their old result, so this question's accuracy will mix both versions.",
    item.status === "pending" &&
      item.fields.categoryId === null &&
      (categoryDeclined
        ? "Its category is marked declined, so this question is declined with it."
        : !categoryWillBeLive &&
          "Its category isn't approved: approve the category to approve this question."),
  ].filter(Boolean) as string[];

  return (
    <>
      {warnings.map((warning) => (
        <Alert key={warning} variant="destructive">
          <WarningIcon />
          <AlertDescription>{warning}</AlertDescription>
        </Alert>
      ))}

      <ReviewNote status={item.status} note={item.note} />

      {item.kind === "edit" && item.base ? (
        <>
          <PixelFrame
            title="changes"
            actions={
              item.live && (
                <Link
                  href={`/admin/questions/${item.live.id}`}
                  className={buttonVariants({ variant: "ghost", size: "xs" })}
                >
                  Open live question
                </Link>
              )
            }
          >
            <QuestionDiff base={item.base} proposed={fields} categoryName={categoryName} />
          </PixelFrame>
          <div className="grid gap-4 xl:grid-cols-2">
            <QuestionCard title="question.before" question={item.base} />
            <QuestionCard title={proposedTitle} question={fields} />
          </div>
        </>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            New question in <strong>{categoryName(fields.categoryId)}</strong>
          </p>
          <QuestionCard title={proposedTitle} question={fields} />
        </>
      )}
    </>
  );
}
