"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

/** A row of native radios styled as pixel toggle buttons (keyboard and form friendly). */
export function SegmentedRadio({
  legend,
  options,
  registration,
}: {
  legend: string;
  options: readonly { value: string; label: string }[];
  registration: UseFormRegisterReturn;
}) {
  return (
    <fieldset>
      <legend className="pixel-label mb-2 text-xs">{legend}</legend>
      <div className="flex flex-wrap">
        {options.map((option) => (
          <label key={option.value} className="-ml-0.5 first:ml-0">
            <input type="radio" value={option.value} className="peer sr-only" {...registration} />
            <span className="border-pixel-shadow bg-background peer-not-checked:hover:bg-muted peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-ring pixel-label relative flex h-9 cursor-pointer items-center border-2 px-3 text-xs peer-focus-visible:z-10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
