"use client";

import { type TrackInput, type TrackValues, slugify } from "../types/category.schema";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "../types/content.constants";
import { useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";

import { TextField } from "@/components/form/text-field";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { CATEGORY_ICON_COMPONENTS } from "./category-icon";

/** Blank name, slug, description, icon and color: the fields tracks and categories share. */
export const EMPTY_GROUP: TrackInput = {
  name: "",
  slug: "",
  description: "",
  icon: "code",
  color: "sw-10",
  isPublished: false,
};

/**
 * Name, slug (follows the name until edited), description, icon and color:
 * the fields tracks and categories share. Used by the admin track and category
 * dialogs and a contributor's proposed category. Only admins see the Published
 * switch. A category form passes its Track picker as `children`, shown first.
 */
export function CategoryFields({
  form,
  slugTouched: initialSlugTouched = false,
  showPublished = false,
  slugHint = "Used in URLs and import files.",
  children,
}: {
  // A category form has these fields too (plus trackId): callers cast it.
  form: UseFormReturn<TrackInput, unknown, TrackValues>;
  /** Start with the slug detached from the name (editing an existing one). */
  slugTouched?: boolean;
  showPublished?: boolean;
  slugHint?: string;
  children?: React.ReactNode;
}) {
  const [slugTouched, setSlugTouched] = useState(initialSlugTouched);
  const { errors } = form.formState;
  const nameField = form.register("name", {
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!slugTouched) form.setValue("slug", slugify(event.target.value));
    },
  });
  const slugField = form.register("slug", { onChange: () => setSlugTouched(true) });
  const color = useWatch({ control: form.control, name: "color" });
  const isPublished = useWatch({ control: form.control, name: "isPublished" });

  return (
    <>
      {children}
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
          description={slugHint}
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

      {showPublished && (
        <label className="flex items-center gap-3">
          <Switch
            checked={isPublished}
            onCheckedChange={(checked) => form.setValue("isPublished", checked)}
          />
          <span>Published</span>
        </label>
      )}
    </>
  );
}
