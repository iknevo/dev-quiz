"use client";

import { cn } from "cn";

type Option<T extends string> = { value: T; label: string; hint?: string; disabled?: boolean };

/**
 * A controlled row of native radios styled as pixel toggle buttons. The
 * segments share the width equally and fill it on phones (on wider screens the
 * row is as wide as its content), so the row never wraps or scrolls. A `hint`,
 * such as a count, goes on a second, smaller line.
 */
export function SegmentedControl<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
  className,
}: {
  legend: string;
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly Option<T>[];
  className?: string;
}) {
  const withHints = options.some((option) => option.hint !== undefined);

  return (
    // A fieldset's min-width defaults to its content's, which stops it shrinking.
    <fieldset className={cn("min-w-0", className)}>
      <legend className="pixel-label mb-2 text-xs">{legend}</legend>
      <div className="grid w-full auto-cols-fr grid-flow-col sm:inline-grid sm:w-auto">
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
