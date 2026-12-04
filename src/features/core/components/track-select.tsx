"use client";

import { type Control, Controller, type FieldError as FormFieldError } from "react-hook-form";

import { OptionSelect } from "@/components/common/option-select";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

/**
 * A category's track, as a select bound to the form's `trackId`. Used by the
 * admin category dialog and a contributor's proposed category.
 */
export function TrackSelect({
  control,
  tracks,
  error,
}: {
  // Any form with a string `trackId` field.
  control: Control<{ trackId: string }>;
  tracks: { id: string; name: string }[];
  error?: FormFieldError;
}) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor="category-track">Track</FieldLabel>
      <Controller
        control={control}
        name="trackId"
        render={({ field }) => (
          <OptionSelect
            id="category-track"
            label="Track"
            value={field.value || null}
            onChange={(v) => field.onChange(v ?? "")}
            options={tracks.map((t) => ({ value: t.id, label: t.name }))}
            className="w-full"
          />
        )}
      />
      <FieldDescription>
        Its mixed quiz only draws from categories in the same track.
      </FieldDescription>
      <FieldError errors={[error]} />
    </Field>
  );
}
