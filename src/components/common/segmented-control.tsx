"use client";

import { cn } from "cn";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option<T extends string> = { value: T; label: string; hint?: string; disabled?: boolean };

/**
 * A controlled row of native radios styled as pixel toggle buttons. The
 * segments share the width equally and fill it on phones (on wider screens the
 * row is as wide as its content), so the row never wraps or scrolls. A `hint`,
 * such as a count, goes on a second, smaller line.
 *
 * With `selectOnMobile`, phones get a full-width dropdown instead of the row:
 * use it when the options are too many or too long to share a phone's width
 * (more than three, or labels longer than a word).
 */
export function SegmentedControl<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
  selectOnMobile = false,
  className,
}: {
  legend: string;
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly Option<T>[];
  selectOnMobile?: boolean;
  className?: string;
}) {
  const withHints = options.some((option) => option.hint !== undefined);
  const itemLabel = (option: Option<T>) =>
    option.hint === undefined ? option.label : `${option.label} · ${option.hint}`;

  return (
    // A fieldset's min-width defaults to its content's, which stops it shrinking.
    <fieldset className={cn("min-w-0", className)}>
      <legend className="pixel-label mb-2 text-xs">{legend}</legend>
      {selectOnMobile && (
        <Select
          items={options.map((option) => ({ value: option.value, label: itemLabel(option) }))}
          value={value}
          onValueChange={(next) => {
            if (next != null) onChange(next);
          }}
        >
          <SelectTrigger aria-label={legend} className="w-full sm:hidden">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                {itemLabel(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <div
        className={cn(
          "w-full auto-cols-fr grid-flow-col sm:inline-grid sm:w-auto",
          selectOnMobile ? "hidden" : "grid"
        )}
      >
        {options.map((option) => (
          <label key={option.value} className="-ml-0.5 min-w-0 first:ml-0">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "border-pixel-shadow bg-background relative flex cursor-pointer flex-col items-center justify-center border-2 px-2 text-center sm:px-4",
                withHints ? "h-12" : "h-10",
                "peer-not-checked:hover:bg-muted peer-checked:bg-primary peer-checked:text-primary-foreground",
                "peer-focus-visible:outline-ring peer-focus-visible:z-10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
                "peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
              )}
            >
              <span className="pixel-label truncate text-xs">{option.label}</span>
              {option.hint !== undefined && (
                <span className="pixel-label truncate text-[10px]">{option.hint}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
