"use client";

import { useCategoryMutations } from "../hooks/use-admin-categories";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

import { CategoryFields, EMPTY_CATEGORY } from "@/features/core/components/category-fields";
import {
  type CategoryInput,
  type CategoryValues,
  categoryInputSchema,
} from "@/features/core/types/category.schema";
import type { Category } from "@/features/core/types/content.types";
import { toastError } from "@/utils/toast-error";

type CategoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this category; omit to create one. */
  category?: Category | null;
};

export function CategoryDialog({ open, onOpenChange, category }: CategoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Keyed so the form resets whenever a different category opens. */}
        {open && (
          <CategoryForm
            key={category?.id ?? "new"}
            category={category}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({ category, onDone }: { category?: Category | null; onDone: () => void }) {
  const { create, update } = useCategoryMutations();
  const form = useForm<CategoryInput, unknown, CategoryValues>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: category
      ? {
          name: category.name,
          slug: category.slug,
          description: category.description,
          icon: category.icon,
          color: category.color,
          isPublished: category.isPublished,
        }
      : EMPTY_CATEGORY,
  });
  const { isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (category) await update.mutateAsync({ id: category.id, values });
      else await create.mutateAsync(values);
    } catch (error) {
      toastError(category ? "Couldn't save the category" : "Couldn't create the category", error);

      return;
    }
    toast.add({
      type: "success",
      title: category ? "Category saved" : "Category created",
      description: values.name,
    });
    onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
        <DialogDescription>Players see published categories on the play screen.</DialogDescription>
      </DialogHeader>

      <CategoryFields form={form} slugTouched={Boolean(category)} showPublished />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {category ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </form>
  );
}
