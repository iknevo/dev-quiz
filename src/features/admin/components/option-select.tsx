"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = { value: string; label: string };

const ALL = "__all__";

/**
 * A labelled select over plain string options. With `allLabel`, it adds an
 * "all" entry that maps to `null` (used by the list filters).
 */
export function OptionSelect({
  id,
  label,
  value,
  onChange,
  options,
  allLabel,
  className,
}: {
  id?: string;
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  options: readonly Option[];
  allLabel?: string;
  className?: string;
}) {
  const items = allLabel ? [{ value: ALL, label: allLabel }, ...options] : [...options];

  return (
    <Select
      items={items}
      value={value ?? (allLabel ? ALL : null)}
      onValueChange={(next) => onChange(next === ALL || next == null ? null : String(next))}
    >
      <SelectTrigger id={id} aria-label={id ? undefined : label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
