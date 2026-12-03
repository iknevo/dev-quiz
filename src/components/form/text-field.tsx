import type * as React from "react";
import type { FieldError as RHFFieldError, UseFormRegisterReturn } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps = Omit<React.ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: string;
  description?: React.ReactNode;
  registration: UseFormRegisterReturn;
  error?: RHFFieldError;
};

/** Label, input, description and error message, wired to react-hook-form `register`. */
export function TextField({
  id,
  label,
  description,
  registration,
  error,
  "aria-describedby": extraDescribedBy,
  ...inputProps
}: TextFieldProps) {
  // Extra ids (e.g. a hint rendered outside the field) are merged in, not overwritten.
  const describedBy = [extraDescribedBy, description && `${id}-description`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...inputProps}
        {...registration}
      />
      {description && <FieldDescription id={`${id}-description`}>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  );
}
