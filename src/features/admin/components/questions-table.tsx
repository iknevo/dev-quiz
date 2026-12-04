"use client";

import { useAdminCategories } from "../hooks/use-admin-categories";
import {
  useExportQuestions,
  useQuestionList,
  useQuestionMutations,
  useQuestionTags,
} from "../hooks/use-admin-questions";
import {
  questionSearchParams,
  toQuestionFilter,
  toQuestionListInput,
} from "../utils/question-search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { OptionSelect } from "@/components/common/option-select";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import {
  ArchiveIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

import { StatusBadge } from "./status-badge";
import { DifficultyBadge } from "@/features/core/components/difficulty-badge";
import {
  DIFFICULTIES,
  QUESTION_STATUSES,
  type QuestionStatus,
} from "@/features/core/types/content.constants";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { downloadJson } from "@/utils/download-json";
import { toastError } from "@/utils/toast-error";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const titleCase = (value: string) => value[0].toUpperCase() + value.slice(1);

export function QuestionsTable() {
  const [params, setParams] = useQueryStates(questionSearchParams);
  const debouncedQ = useDebouncedValue(params.q, 300);
  const input = toQuestionListInput({ ...params, q: debouncedQ });
  const { data, isFetching, isError, refetch } = useQuestionList(input);
  const { data: categories } = useAdminCategories();
  const { data: tags = [] } = useQuestionTags();
  const { setStatus, remove } = useQuestionMutations();
  const exportQuestions = useExportQuestions();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const items = data?.items ?? [];
  const pageIds = items.map((q) => q.id);
  const selectedOnPage = pageIds.filter((id) => selected.has(id));
  const allSelected = pageIds.length > 0 && selectedOnPage.length === pageIds.length;
  const filtered = Boolean(
    params.category || params.status || params.difficulty || params.tag || params.q
  );

  /** Changing a filter goes back to page 1 and clears the selection. */
  const setFilter = (patch: Partial<typeof params>) => {
    setSelected(new Set());
    void setParams({ ...patch, page: 1 });
  };

  const toggleAll = (checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);

      for (const id of pageIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }

      return next;
    });

  const toggleOne = (id: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);

      if (checked) next.add(id);
      else next.delete(id);

      return next;
    });

  const bulkStatus = async (status: QuestionStatus) => {
    try {
      const { updated } = await setStatus.mutateAsync({ ids: [...selected], status });

      toast.add({ type: "success", title: `${updated} question(s) set to ${status}` });
      setSelected(new Set());
    } catch (error) {
      toastError("Couldn't update the questions", error);
    }
  };

  const bulkDelete = async () => {
    try {
      const { deleted, kept } = await remove.mutateAsync({ ids: [...selected] });

      toast.add({
        type: kept ? "warning" : "success",
        title: `${deleted} question(s) deleted`,
        description: kept
          ? `${kept} already have answers from players, so they were kept. Archive them instead.`
          : undefined,
      });
      setSelected(new Set());
      setConfirmDelete(false);
    } catch (error) {
      toastError("Couldn't delete the questions", error);
    }
  };

  const onExport = async () => {
    try {
      const file = await exportQuestions.mutateAsync(toQuestionFilter(params));

      if (file.questions.length === 0) {
        toast.add({
          type: "warning",
          title: "Nothing to export",
          description: "No question matches the filters.",
        });

        return;
      }
      downloadJson(
        file,
        `devquiz-${file.category ?? "questions"}-${new Date().toISOString().slice(0, 10)}.json`
      );
    } catch (error) {
      toastError("Export failed", error);
    }
  };

  return (
    <>
      <PageHeader
        title="Questions"
        description="Write, review and publish the question bank."
        actions={
          <>
            <Button variant="outline" onClick={onExport} disabled={exportQuestions.isPending}>
              <DownloadIcon />
              Export
            </Button>
            <Link href="/admin/questions/import" className={buttonVariants({ variant: "outline" })}>
              <UploadIcon />
              Import
            </Link>
            <Link href="/admin/questions/new" className={buttonVariants()}>
              <PlusIcon />
              New question
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-6 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search prompts"
            placeholder="Search prompts…"
            className="pl-10"
            value={params.q}
            onChange={(event) => setFilter({ q: event.target.value })}
          />
        </div>
        <OptionSelect
          label="Category"
          allLabel="All categories"
          value={params.category}
          onChange={(category) => setFilter({ category })}
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          className="w-44"
        />
        <OptionSelect
          label="Status"
          allLabel="Any status"
          value={params.status}
          onChange={(status) => setFilter({ status: status as QuestionStatus | null })}
          options={QUESTION_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))}
          className="w-36"
        />
        <OptionSelect
          label="Difficulty"
          allLabel="Any difficulty"
          value={params.difficulty}
          onChange={(difficulty) =>
            setFilter({ difficulty: difficulty as (typeof DIFFICULTIES)[number] | null })
          }
          options={DIFFICULTIES.map((d) => ({ value: d, label: titleCase(d) }))}
          className="w-36"
        />
        {tags.length > 0 && (
          <OptionSelect
            label="Tag"
            allLabel="Any tag"
            value={params.tag}
            onChange={(tag) => setFilter({ tag })}
            options={tags.map((t) => ({ value: t, label: `#${t}` }))}
            className="w-36"
          />
        )}
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilter({ category: null, status: null, difficulty: null, tag: null, q: "" })
            }
          >
            Clear filters
          </Button>
        )}
      </div>

      {selected.size > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="border-pixel-shadow bg-accent text-accent-foreground pixel-shadow-sm flex flex-wrap items-center gap-2 border-2 px-3 py-2"
        >
          <span className="pixel-label mr-auto text-xs">{selected.size} selected</span>
          <Button
            size="sm"
            variant="success"
            disabled={setStatus.isPending}
            onClick={() => bulkStatus("published")}
          >
            Publish
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={setStatus.isPending}
            onClick={() => bulkStatus("draft")}
          >
            Unpublish
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={setStatus.isPending}
            onClick={() => bulkStatus("archived")}
          >
            <ArchiveIcon />
            Archive
          </Button>
          <Button size="sm" variant="destructive" onClick={() => setConfirmDelete(true)}>
            <TrashIcon />
            Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      <PixelFrame
        title={`questions.db · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">Couldn&apos;t load questions.</p>
        ) : items.length === 0 && data ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground">
              {filtered ? "No question matches these filters." : "No questions yet."}
            </p>
            {!filtered && (
              <Link href="/admin/questions/new" className={buttonVariants({ variant: "outline" })}>
                <PlusIcon />
                Write the first one
              </Link>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all on this page"
                    checked={allSelected}
                    indeterminate={selectedOnPage.length > 0 && !allSelected}
                    onCheckedChange={(checked) => toggleAll(checked)}
                  />
                </TableHead>
                <TableHead>Prompt</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Accuracy</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((question) => {
                const category = categoryById.get(question.categoryId);
                const { answered, correct } = question.stats;

                return (
                  <TableRow
                    key={question.id}
                    data-state={selected.has(question.id) ? "selected" : undefined}
                  >
                    <TableCell>
                      <Checkbox
                        aria-label="Select question"
                        checked={selected.has(question.id)}
                        onCheckedChange={(checked) => toggleOne(question.id, checked)}
                      />
                    </TableCell>
                    <TableCell className="max-w-md whitespace-normal">
                      <Link
                        href={`/admin/questions/${question.id}`}
                        className="line-clamp-2 underline-offset-4 hover:underline"
                      >
                        {question.prompt}
                      </Link>
                      {question.code && (
                        <span className="text-muted-foreground font-mono text-xs">
                          + {question.code.lang} snippet
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{category?.name ?? "—"}</TableCell>
                    <TableCell>
                      <DifficultyBadge difficulty={question.difficulty} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={question.status} />
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">
                      {answered ? `${Math.round((correct / answered) * 100)}% of ${answered}` : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {dateFormat.format(question.updatedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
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

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${selected.size} question(s)?`}
        description="Questions players have already answered are kept; archive those instead. This can't be undone."
        confirmLabel="Delete"
        pending={remove.isPending}
        onConfirm={bulkDelete}
      />
    </>
  );
}
