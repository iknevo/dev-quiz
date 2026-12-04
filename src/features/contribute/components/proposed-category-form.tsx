"use client";

import { useContributeTracks } from "../hooks/use-contribute";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Control, type UseFormReturn, useForm } from "react-hook-form";

import { PixelFrame } from "@/components/common/pixel-frame";
import { Button } from "@/components/ui/button";

import { CategoryFields, EMPTY_GROUP } from "@/features/core/components/category-fields";
import { TrackSelect } from "@/features/core/components/track-select";
import {
  type CategoryInput,
  type CategoryValues,
  type TrackInput,
  type TrackValues,
  categoryInputSchema,
} from "@/features/core/types/category.schema";
import type {
  ProposedCategoryFields,
  ProposedCategoryValues,
} from "@/features/core/types/submission.types";

/**
 * A proposed category's name, slug, icon and color. There's no Published
 * switch: approving the category publishes it with its first question.
 */
export function ProposedCategoryForm({
  category,
  submitLabel,
  onSave,
  onCancel,
}: {
  category?: ProposedCategoryFields;
  submitLabel: string;
  onSave: (values: ProposedCategoryValues) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const { data: tracks } = useContributeTracks();
  const form = useForm<CategoryInput, unknown, CategoryValues>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: category
      ? { ...category, trackId: category.trackId ?? tracks[0]?.id ?? "", isPublished: false }
      : { ...EMPTY_GROUP, trackId: tracks[0]?.id ?? "" },
  });

  return (
    <form
      noValidate
      aria-label="Proposed category"
      onSubmit={form.handleSubmit(({ isPublished: _published, ...values }) => onSave(values))}
      className="flex flex-col gap-4"
    >
      <PixelFrame title="category.proposed">
        <div className="flex flex-col gap-4">
          <CategoryFields
            form={form as unknown as UseFormReturn<TrackInput, unknown, TrackValues>}
            slugTouched={Boolean(category)}
          >
            <TrackSelect
              control={form.control as unknown as Control<{ trackId: string }>}
              tracks={tracks}
              error={form.formState.errors.trackId}
            />
          </CategoryFields>
        </div>
      </PixelFrame>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
