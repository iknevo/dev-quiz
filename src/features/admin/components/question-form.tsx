"use client";

import { useAdminCategories } from "../hooks/use-admin-categories";
import { useQuestionMutations } from "../hooks/use-admin-questions";
import { toastError } from "../utils/toast-error";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { PixelFrame } from "@/components/common/pixel-frame";
import { CloseIcon, CodeIcon, PlusIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import { OptionSelect } from "./option-select";
import { SegmentedRadio } from "./segmented-radio";
import { QuestionCard } from "@/features/core/components/question-card";
import {
  CODE_LANGS,
  DIFFICULTIES,
  MAX_OPTIONS,
  MAX_REFERENCES,
  MIN_OPTIONS,
  QUESTION_STATUSES,
  type QuestionType,
} from "@/features/core/types/content.constants";
import type { Question } from "@/features/core/types/content.types";
import {
  type QuestionInput,
  type QuestionValues,
  optionId,
  questionInputSchema,
} from "@/features/core/types/question.schema";
import { useSfx } from "@/hooks/use-sfx";

const TYPE_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "multiple", label: "Multiple" },
  { value: "true_false", label: "True / False" },
] as const;

const DIFFICULTY_OPTIONS = DIFFICULTIES.map((d) => ({ value: d, label: d }));

const TRUE_FALSE = [
  { id: "o1", text: "True" },
  { id: "o2", text: "False" },
];

const blankOptions = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: optionId(i), text: "" }));

/** The next id not used by any option: o1…o6 stay stable when rows are removed. */
const nextOptionId = (options: { id: string }[]) => {
  const used = new Set(options.map((o) => o.id));
  let i = 0;

  while (used.has(optionId(i))) i++;

  return optionId(i);
};

const parseTags = (value: string) =>
  value
    .split(/[,\s]+/)
    .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
    .filter(Boolean);

function defaultsFrom(question?: Question | null, categoryId?: string): QuestionInput {
  if (question) {
    return {
      categoryId: question.categoryId,
      type: question.type,
      prompt: question.prompt,
      code: question.code,
      options: question.options,
      correctOptionIds: question.correctOptionIds,
      explanation: question.explanation,
      difficulty: question.difficulty,
      tags: question.tags,
      references: question.references ?? [],
      status: question.status,
    };
  }

  return {
    categoryId: categoryId ?? "",
    type: "single",
    prompt: "",
    code: null,
    options: blankOptions(4),
    correctOptionIds: [],
    explanation: "",
    difficulty: "easy",
    tags: [],
    references: [],
    status: "draft",
  };
}

export function QuestionForm({ question }: { question?: Question | null }) {
  const router = useRouter();
  const { play } = useSfx();
  const { data: categories } = useAdminCategories();
  const { create, update } = useQuestionMutations();
  const form = useForm<QuestionInput, unknown, QuestionValues>({
    resolver: zodResolver(questionInputSchema),
    defaultValues: defaultsFrom(question, categories[0]?.id),
  });
  const { control, register, setValue, getValues, formState } = form;
  const { errors, isSubmitting } = formState;
  const options = useFieldArray({ control, name: "options", keyName: "key" });
  const references = useFieldArray({ control, name: "references", keyName: "key" });
  const values = useWatch({ control }) as QuestionInput;
  const [tagText, setTagText] = useState(() => (question?.tags ?? []).join(", "));

  const type = values.type ?? "single";
  const correct = values.correctOptionIds ?? [];
  const code = values.code ?? null;
  const isTrueFalse = type === "true_false";

  const typeField = register("type", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value as QuestionType;
      const current = getValues("options");

      if (next === "true_false") {
        options.replace(TRUE_FALSE);
        setValue("correctOptionIds", []);
      } else if (current.length === 2 && current.every((o, i) => o.text === TRUE_FALSE[i].text)) {
        options.replace(blankOptions(4));
        setValue("correctOptionIds", []);
      } else if (next === "single") {
        setValue("correctOptionIds", getValues("correctOptionIds").slice(0, 1));
      }
    },
  });

  const toggleCorrect = (id: string, checked: boolean) => {
    const ids = getValues("correctOptionIds");

    if (type === "multiple") {
      setValue("correctOptionIds", checked ? [...ids, id] : ids.filter((x) => x !== id), {
        shouldValidate: formState.isSubmitted,
      });
    } else if (checked) {
      setValue("correctOptionIds", [id], { shouldValidate: formState.isSubmitted });
    }
  };

  const removeOption = (index: number) => {
    const id = getValues(`options.${index}.id`);

    options.remove(index);
    setValue(
      "correctOptionIds",
      getValues("correctOptionIds").filter((x) => x !== id)
    );
  };

  const save = (mode: "close" | "another") =>
    form.handleSubmit(async (data) => {
      try {
        if (question) await update.mutateAsync({ id: question.id, values: data });
        else await create.mutateAsync(data);
      } catch (error) {
        toastError("Couldn't save the question", error);

        return;
      }

      play("correct");
      toast.add({
        type: "success",
        title: question ? "Question saved" : "Question created",
        description:
          data.status === "published" ? "It's live for players." : `Saved as ${data.status}.`,
      });

      if (mode === "another") {
        // Keep the context (category, type, level) so a batch of questions goes fast.
        form.reset({
          ...defaultsFrom(null, data.categoryId),
          type: data.type,
          options: data.type === "true_false" ? TRUE_FALSE : blankOptions(4),
          difficulty: data.difficulty,
          tags: data.tags,
          status: data.status,
        });
        setTagText(data.tags.join(", "));
        window.scrollTo({ top: 0 });
      } else {
        router.push("/admin/questions");
      }
    });

  const optionsErrors = [
    errors.options?.message ?? errors.options?.root?.message,
    errors.correctOptionIds?.message,
  ].filter(Boolean);

  if (categories.length === 0) {
    return (
      <PixelFrame title="no categories">
        <div className="flex flex-col items-start gap-3">
          <p>Questions belong to a category. Create one first.</p>
          <Link href="/admin/categories" className={buttonVariants()}>
            Go to categories
          </Link>
        </div>
      </PixelFrame>
    );
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <form
        noValidate
        onSubmit={save("close")}
        className="flex flex-col gap-5"
        aria-label={question ? "Edit question" : "New question"}
      >
        <PixelFrame title="question.edit">
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={errors.categoryId ? true : undefined}>
                <FieldLabel htmlFor="q-category">Category</FieldLabel>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <OptionSelect
                      id="q-category"
                      label="Category"
                      value={field.value || null}
                      onChange={(v) => field.onChange(v ?? "")}
                      options={categories.map((c) => ({ value: c.id, label: c.name }))}
                      className="w-full"
                    />
                  )}
                />
                <FieldError errors={[errors.categoryId]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="q-status">Status</FieldLabel>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <OptionSelect
                      id="q-status"
                      label="Status"
                      value={field.value ?? "draft"}
                      onChange={(v) => field.onChange(v ?? "draft")}
                      options={QUESTION_STATUSES.map((s) => ({ value: s, label: s }))}
                      className="w-full"
                    />
                  )}
                />
              </Field>
            </div>

            <div className="flex flex-wrap gap-6">
              <SegmentedRadio legend="Type" options={TYPE_OPTIONS} registration={typeField} />
              <SegmentedRadio
                legend="Difficulty"
                options={DIFFICULTY_OPTIONS}
                registration={register("difficulty")}
              />
            </div>

            <Field data-invalid={errors.prompt ? true : undefined}>
              <FieldLabel htmlFor="q-prompt">Prompt</FieldLabel>
              <Textarea
                id="q-prompt"
                rows={3}
                aria-invalid={errors.prompt ? true : undefined}
                aria-describedby="q-prompt-hint"
                {...register("prompt")}
              />
              <FieldDescription id="q-prompt-hint">
                Markdown: `inline code`, **bold**, lists and links.
              </FieldDescription>
              <FieldError errors={[errors.prompt]} />
            </Field>

            {code ? (
              <fieldset className="border-border flex flex-col gap-3 border-2 border-dashed p-3">
                <legend className="pixel-label px-1 text-xs">Code snippet</legend>
                <div className="flex items-center gap-2">
                  <Controller
                    control={control}
                    name="code.lang"
                    render={({ field }) => (
                      <OptionSelect
                        label="Language"
                        value={field.value ?? "tsx"}
                        onChange={(v) => field.onChange(v ?? "tsx")}
                        options={CODE_LANGS.map((l) => ({ value: l, label: l }))}
                        className="w-32"
                      />
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    onClick={() => setValue("code", null)}
                  >
                    <CloseIcon />
                    Remove
                  </Button>
                </div>
                <Textarea
                  aria-label="Code"
                  rows={6}
                  spellCheck={false}
                  className="font-mono"
                  aria-invalid={errors.code?.source ? true : undefined}
                  {...register("code.source")}
                />
                <FieldError errors={[errors.code?.source]} />
              </fieldset>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => setValue("code", { lang: "tsx", source: "" })}
              >
                <CodeIcon />
                Add code snippet
              </Button>
            )}

            <fieldset className="flex flex-col gap-2">
              <legend className="pixel-label mb-1 text-xs">
                Options{" "}
                <span className="text-muted-foreground normal-case">
                  ({type === "multiple" ? "tick every correct one" : "mark the correct one"})
                </span>
              </legend>
              {options.fields.map((field, index) => {
                const id = values.options?.[index]?.id ?? field.id;
                const isCorrect = correct.includes(id);
                const letter = String.fromCharCode(65 + index);

                return (
                  <div key={field.key} className="flex items-start gap-2">
                    {type === "multiple" ? (
                      <Checkbox
                        className="mt-2.5"
                        aria-label={`Option ${letter} is correct`}
                        checked={isCorrect}
                        onCheckedChange={(checked) => toggleCorrect(id, checked)}
                      />
                    ) : (
                      <input
                        type="radio"
                        name="correct-option"
                        aria-label={`Option ${letter} is correct`}
                        checked={isCorrect}
                        onChange={(event) => toggleCorrect(id, event.target.checked)}
                        className="accent-primary mt-2.5 size-5"
                      />
                    )}
                    <span className="pixel-label bg-muted border-border mt-1 flex size-8 shrink-0 items-center justify-center border-2 text-xs">
                      {letter}
                    </span>
                    <div className="flex flex-1 flex-col gap-1">
                      <Input
                        aria-label={`Option ${letter}`}
                        readOnly={isTrueFalse}
                        aria-invalid={errors.options?.[index]?.text ? true : undefined}
                        className={cn(isCorrect && "border-success")}
                        {...register(`options.${index}.text`)}
                      />
                      <FieldError errors={[errors.options?.[index]?.text]} />
                    </div>
                    {!isTrueFalse && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove option ${letter}`}
                        disabled={options.fields.length <= MIN_OPTIONS}
                        onClick={() => removeOption(index)}
                      >
                        <CloseIcon />
                      </Button>
                    )}
                  </div>
                );
              })}
              {!isTrueFalse && options.fields.length < MAX_OPTIONS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="self-start"
                  onClick={() =>
                    options.append({ id: nextOptionId(getValues("options")), text: "" })
                  }
                >
                  <PlusIcon />
                  Add option
                </Button>
              )}
              {optionsErrors.map((message) => (
                <p key={message} role="alert" className="text-destructive-strong text-sm">
                  {message}
                </p>
              ))}
            </fieldset>

            <Field data-invalid={errors.explanation ? true : undefined}>
              <FieldLabel htmlFor="q-explanation">Explanation</FieldLabel>
              <Textarea
                id="q-explanation"
                rows={4}
                aria-invalid={errors.explanation ? true : undefined}
                aria-describedby="q-explanation-hint"
                {...register("explanation")}
              />
              <FieldDescription id="q-explanation-hint">
                Shown after every answer. Say why the right answer is right, and why the tempting
                wrong one is wrong.
              </FieldDescription>
              <FieldError errors={[errors.explanation]} />
            </Field>

            <fieldset className="flex flex-col gap-2">
              <legend className="pixel-label mb-1 text-xs">
                Learn more{" "}
                <span className="text-muted-foreground normal-case">(optional links)</span>
              </legend>
              {references.fields.map((field, index) => (
                <div key={field.key} className="flex items-start gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <Input
                        aria-label={`Link ${index + 1} title`}
                        placeholder="useEffect – React docs"
                        aria-invalid={errors.references?.[index]?.title ? true : undefined}
                        {...register(`references.${index}.title`)}
                      />
                      <FieldError errors={[errors.references?.[index]?.title]} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Input
                        type="url"
                        aria-label={`Link ${index + 1} URL`}
                        placeholder="https://react.dev/reference/react/useEffect"
                        aria-invalid={errors.references?.[index]?.url ? true : undefined}
                        {...register(`references.${index}.url`)}
                      />
                      <FieldError errors={[errors.references?.[index]?.url]} />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove link ${index + 1}`}
                    onClick={() => references.remove(index)}
                  >
                    <CloseIcon />
                  </Button>
                </div>
              ))}
              {references.fields.length < MAX_REFERENCES && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="self-start"
                  onClick={() => references.append({ title: "", url: "" })}
                >
                  <PlusIcon />
                  Add link
                </Button>
              )}
              <FieldError
                errors={[errors.references?.root, errors.references as { message?: string }]}
              />
            </fieldset>

            <Field data-invalid={errors.tags ? true : undefined}>
              <FieldLabel htmlFor="q-tags">Tags</FieldLabel>
              <Input
                id="q-tags"
                placeholder="hooks, state"
                autoComplete="off"
                value={tagText}
                onChange={(event) => {
                  setTagText(event.target.value);
                  setValue("tags", parseTags(event.target.value));
                }}
              />
              <FieldError
                errors={[
                  errors.tags as { message?: string } | undefined,
                  ...(Array.isArray(errors.tags) ? errors.tags : []),
                ]}
              />
            </Field>
          </div>
        </PixelFrame>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {question ? "Save" : "Create"}
          </Button>
          {!question && (
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={save("another")}
            >
              Create and add another
            </Button>
          )}
          <Link href="/admin/questions" className={buttonVariants({ variant: "ghost" })}>
            Cancel
          </Link>
        </div>
      </form>

      <div className="xl:sticky xl:top-24">
        <p className="pixel-label text-muted-foreground mb-2 text-xs">Live preview</p>
        <QuestionCard
          question={{
            type,
            prompt: values.prompt ?? "",
            code,
            options: (values.options ?? []).map((o, i) => ({
              id: o?.id ?? optionId(i),
              text: o?.text ?? "",
            })),
            correctOptionIds: correct,
            explanation: values.explanation ?? "",
            difficulty: values.difficulty ?? "easy",
            tags: parseTags(tagText),
            references: (values.references ?? []).filter((r) => r?.title && r?.url) as {
              title: string;
              url: string;
            }[],
          }}
        />
      </div>
    </div>
  );
}
