"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { PixelFrame } from "@/components/common/pixel-frame";
import { Button } from "@/components/ui/button";

import { CategoryFields, EMPTY_CATEGORY } from "@/features/core/components/category-fields";
import {
  type CategoryInput,
  type CategoryValues,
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
  const form = useForm<CategoryInput, unknown, CategoryValues>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: category ? { ...category, isPublished: false } : EMPTY_CATEGORY,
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
          <CategoryFields form={form} slugTouched={Boolean(category)} />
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
