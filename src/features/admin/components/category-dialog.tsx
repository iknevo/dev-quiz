"use client";

import { useCategoryMutations } from "../hooks/use-admin-categories";
import { toastError } from "../utils/toast-error";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import { CATEGORY_ICON_COMPONENTS } from "@/features/core/components/category-icon";
import {
  type CategoryInput,
  type CategoryValues,
  categoryInputSchema,
  slugify,
} from "@/features/core/types/category.schema";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/features/core/types/content.constants";
import type { Category } from "@/features/core/types/content.types";

const EMPTY: CategoryInput = {
  name: "",
  slug: "",
  description: "",
  icon: "code",
  color: "sw-10",
  isPublished: false,
};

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
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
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
      : EMPTY,
  });
  const { errors, isSubmitting } = form.formState;
  const nameField = form.register("name", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!slugTouched) form.setValue("slug", slugify(event.target.value));
    },
  });
  const slugField = form.register("slug", { onChange: () => setSlugTouched(true) });
  const color = useWatch({ control: form.control, name: "color" });
  const isPublished = useWatch({ control: form.control, name: "isPublished" });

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

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="category-name"
          label="Name"
          autoComplete="off"
          registration={nameField}
          error={errors.name}
        />
        <TextField
          id="category-slug"
          label="Slug"
          autoComplete="off"
          description="Used in URLs and import files."
          registration={slugField}
          error={errors.slug}
        />
      </div>

      <Field data-invalid={errors.description ? true : undefined}>
        <FieldLabel htmlFor="category-description">Description</FieldLabel>
        <Textarea id="category-description" rows={2} {...form.register("description")} />
        <FieldError errors={[errors.description]} />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="pixel-label mb-2 text-xs">Icon</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ICONS.map((key) => {
            const Icon = CATEGORY_ICON_COMPONENTS[key];

            return (
              <label key={key} style={{ ["--tile" as string]: `var(--${color})` }}>
                <input
                  type="radio"
                  value={key}
                  className="peer sr-only"
                  aria-label={key}
                  {...form.register("icon")}
                />
                <span className="border-border peer-checked:border-pixel-shadow peer-focus-visible:outline-ring peer-not-checked:hover:bg-muted flex size-11 cursor-pointer items-center justify-center border-2 peer-checked:bg-[var(--tile)] peer-checked:text-[var(--sw-0)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                  <Icon className="pixelated size-6" aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="pixel-label mb-2 text-xs">Color</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((key) => (
            <label key={key}>
              <input
                type="radio"
                value={key}
                className="peer sr-only"
                aria-label={`Color ${key}`}
                {...form.register("color")}
              />
              <span
                className="border-pixel-shadow peer-checked:outline-foreground peer-focus-visible:outline-ring block size-8 cursor-pointer border-2 peer-checked:outline-2 peer-checked:outline-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
                style={{ backgroundColor: `var(--${key})` }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-3">
        <Switch
          checked={isPublished}
          onCheckedChange={(checked) => form.setValue("isPublished", checked)}
        />
        <span>Published</span>
      </label>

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
