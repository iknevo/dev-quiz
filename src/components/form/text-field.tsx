"use client";

import { cn } from "cn";
import { useState } from "react";
import type * as React from "react";
import type { FieldError as RHFFieldError, UseFormRegisterReturn } from "react-hook-form";

import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps = Omit<React.ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: string;
  description?: React.ReactNode;
  registration: UseFormRegisterReturn;
  error?: RHFFieldError;
};

/**
 * Label, input, description and error message, wired to react-hook-form
 * `register`. Password fields get a show/hide toggle inside the input.
 */
export function TextField({
  id,
  label,
  description,
  registration,
  error,
  type,
  className,
  "aria-describedby": extraDescribedBy,
  ...inputProps
}: TextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  // Extra ids (e.g. a hint rendered outside the field) are merged in, not overwritten.
  const describedBy = [extraDescribedBy, description && `${id}-description`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(isPassword && "pr-11", className)}
          {...inputProps}
          {...registration}
        />
        {isPassword && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            aria-controls={id}
            onClick={() => setRevealed((r) => !r)}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 -translate-y-1/2"
          >
            {revealed ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        )}
      </div>
      {description && <FieldDescription id={`${id}-description`}>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  );
}
