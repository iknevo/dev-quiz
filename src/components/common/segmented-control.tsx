"use client";

import { cn } from "cn";

type Option<T extends string> = { value: T; label: string; disabled?: boolean };

/** A controlled row of native radios styled as pixel toggle buttons. */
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
  return (
    <fieldset className={className}>
      <legend className="pixel-label mb-2 text-xs">{legend}</legend>
      <div className="flex flex-wrap">
        {options.map((option) => (
          <label key={option.value} className="-ml-0.5 first:ml-0">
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
                "border-pixel-shadow bg-background pixel-label relative flex h-10 cursor-pointer items-center border-2 px-4 text-xs",
                "peer-not-checked:hover:bg-muted peer-checked:bg-primary peer-checked:text-primary-foreground",
                "peer-focus-visible:outline-ring peer-focus-visible:z-10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
                "peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
