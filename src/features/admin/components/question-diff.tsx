import { cn } from "cn";

import type { ProposedFields } from "@/features/core/types/submission.types";

type Side = Omit<ProposedFields, "categoryId"> & { categoryId: string | null };

type Change = { label: string; before: string; after: string; mono?: boolean };

const letter = (i: number) => String.fromCharCode(65 + i);

const optionsText = (f: Side) =>
  f.options
    .map((o, i) => `${f.correctOptionIds.includes(o.id) ? "✓" : "·"} ${letter(i)}. ${o.text}`)
    .join("\n");

const correctText = (f: Side) =>
  f.options
    .filter((o) => f.correctOptionIds.includes(o.id))
    .map((o) => o.text)
    .join("\n") || "—";

const codeText = (f: Side) => (f.code ? `[${f.code.lang}]\n${f.code.source}` : "—");

const referencesText = (f: Side) =>
  f.references.map((r) => `${r.title} — ${r.url}`).join("\n") || "—";

/** The fields that differ between the live question and the proposal, in reading order. */
function changesBetween(base: Side, next: Side, categoryName: (id: string | null) => string) {
  const fields: [string, (f: Side) => string, boolean?][] = [
    ["Category", (f) => categoryName(f.categoryId)],
    ["Type", (f) => f.type.replace("_", " / ")],
    ["Difficulty", (f) => f.difficulty],
    ["Prompt", (f) => f.prompt],
    ["Code", codeText, true],
    ["Options", optionsText],
    ["Correct answer", correctText],
    ["Explanation", (f) => f.explanation],
    ["Tags", (f) => f.tags.join(", ") || "—"],
    ["Links", referencesText],
  ];
  const changes: Change[] = [];
  const same: string[] = [];

  for (const [label, read, mono] of fields) {
    const before = read(base);
    const after = read(next);

    if (before === after) same.push(label);
    else changes.push({ label, before, after, mono });
  }

  return { changes, same };
}

/**
 * A field-by-field diff of a proposed edit: the live value struck through,
 * the proposed one under it. Plain text, so whitespace and markdown changes show.
 */
export function QuestionDiff({
  base,
  proposed,
  categoryName,
}: {
  base: Side;
  proposed: Side;
  categoryName: (id: string | null) => string;
}) {
  const { changes, same } = changesBetween(base, proposed, categoryName);

  return (
    <div className="flex flex-col gap-4">
      {changes.length === 0 && <p className="text-muted-foreground">No differences.</p>}
      {changes.map((change) => (
        <div key={change.label} className="flex flex-col gap-1">
          <p className="pixel-label text-xs">{change.label}</p>
          <div
            className={cn(
              "border-destructive bg-card text-muted-foreground border-l-4 px-3 py-2 text-sm wrap-break-word whitespace-pre-wrap line-through decoration-1",
              change.mono && "font-mono text-xs"
            )}
          >
            <span className="sr-only">Before: </span>
            {change.before}
          </div>
          <div
            className={cn(
              "border-success bg-card border-l-4 px-3 py-2 text-sm wrap-break-word whitespace-pre-wrap",
              change.mono && "font-mono text-xs"
            )}
          >
            <span className="sr-only">After: </span>
            {change.after}
          </div>
        </div>
      ))}
      {same.length > 0 && changes.length > 0 && (
        <p className="text-muted-foreground text-xs">Unchanged: {same.join(", ")}.</p>
      )}
    </div>
  );
}
