"use client";

import { useBankQuestions, useContributeCategories } from "../hooks/use-contribute";
import { questionBrowseParams, toQuestionBrowseInput } from "../utils/search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { FilterBar } from "@/components/common/filter-bar";
import { OptionSelect } from "@/components/common/option-select";
import { PageHeader } from "@/components/common/page-header";
import { Pager } from "@/components/common/pager";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { SearchIcon } from "@/components/icons";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { DifficultyBadge } from "@/features/core/components/difficulty-badge";
import { DIFFICULTIES, type Difficulty } from "@/features/core/types/content.constants";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

/** Live questions, read-only: pick one to propose an improvement. */
export function QuestionBank() {
  const [params, setParams] = useQueryStates(questionBrowseParams);
  const debouncedQ = useDebouncedValue(params.q, 300);
  const { data, isFetching, refetch } = useBankQuestions(
    toQuestionBrowseInput({ ...params, q: debouncedQ })
  );
  const { data: categories } = useContributeCategories();
  const names = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <PageHeader
        title="Question bank"
        description="Every live question. Open one to fix a typo, sharpen the explanation or correct the answer."
      />

      <FilterBar
        search={
          <div className="relative">
            <SearchIcon
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-6 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search prompts"
              placeholder="Search prompts…"
              className="pl-10"
              value={params.q}
              onChange={(event) => void setParams({ q: event.target.value, page: 1 })}
            />
          </div>
        }
      >
        <OptionSelect
          label="Category"
          allLabel="Any category"
          value={params.category}
          onChange={(category) => void setParams({ category, page: 1 })}
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          className="w-full"
        />
        <OptionSelect
          label="Difficulty"
          allLabel="Any level"
          value={params.difficulty}
          onChange={(difficulty) =>
            void setParams({ difficulty: difficulty as Difficulty | null, page: 1 })
          }
          options={DIFFICULTIES.map((d) => ({ value: d, label: d }))}
          className="w-full"
        />
      </FilterBar>

      <PixelFrame
        title={`questions · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {data && data.items.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">No questions match.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="hidden sm:table-cell">Level</TableHead>
                <TableHead className="hidden text-right lg:table-cell">Accuracy</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="max-w-md whitespace-normal">
                    <Link
                      href={`/contribute/questions/${q.id}`}
                      className="line-clamp-2 underline-offset-4 hover:underline"
                    >
                      {q.prompt}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {names.get(q.categoryId) ?? "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <DifficultyBadge difficulty={q.difficulty} />
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums lg:table-cell">
                    {q.stats.answered
                      ? `${Math.round((q.stats.correct / q.stats.answered) * 100)}%`
                      : "—"}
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
