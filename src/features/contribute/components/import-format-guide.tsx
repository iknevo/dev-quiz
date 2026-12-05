"use client";

import { useContributeCategories } from "../hooks/use-contribute";

import { CodeBlock } from "@/components/common/code-block";
import { PixelFrame } from "@/components/common/pixel-frame";
import { ChevronRightIcon, DownloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  CODE_LANGS,
  DIFFICULTIES,
  MAX_IMPORT_ROWS,
  MAX_OPTIONS,
  MAX_REFERENCES,
  MAX_TAGS,
  MIN_OPTIONS,
  QUESTION_TYPES,
} from "@/features/core/types/content.constants";
import { IMPORT_EXAMPLE } from "@/features/core/utils/import-example";
import { downloadJson } from "@/utils/download-json";

const code = (values: readonly string[]) => values.map((v) => `"${v}"`).join(", ");

/** Every field of a v1 row, with the limits the server enforces. */
const FIELDS: { name: string; required: boolean; rule: React.ReactNode }[] = [
  {
    name: "version",
    required: true,
    rule: (
      <>
        Always <code>1</code>: the version of this file format, set once at the top of the file. A
        file with any other value is rejected as a whole. Exported files already carry it.
      </>
    ),
  },
  {
    name: "type",
    required: true,
    rule: (
      <>
        {code(QUESTION_TYPES)}. <code>multiple</code> allows several correct options;{" "}
        <code>true_false</code> has exactly 2 options.
      </>
    ),
  },
  { name: "prompt", required: true, rule: "Markdown, 5 to 2000 characters." },
  {
    name: "options",
    required: true,
    rule: `${MIN_OPTIONS} to ${MAX_OPTIONS} strings, up to 300 characters each, no two the same.`,
  },
  {
    name: "correct",
    required: true,
    rule: (
      <>
        Zero-based indexes into <code>options</code>: <code>[1]</code> means the second option.
        Exactly one, except for <code>multiple</code>.
      </>
    ),
  },
  {
    name: "explanation",
    required: true,
    rule: "Markdown, 10 to 4000 characters. Players read it after every answer: say why the right answer is right.",
  },
  { name: "difficulty", required: true, rule: code(DIFFICULTIES) },
  {
    name: "code",
    required: false,
    rule: (
      <>
        <code>{"{ lang, source }"}</code>. <code>lang</code> is one of {code(CODE_LANGS)};{" "}
        <code>source</code> is up to 4000 characters.
      </>
    ),
  },
  {
    name: "tags",
    required: false,
    rule: `Up to ${MAX_TAGS} lowercase tags (letters, digits, - . + #), 24 characters each.`,
  },
  {
    name: "references",
    required: false,
    rule: `Up to ${MAX_REFERENCES} "learn more" links: { title, url } with a full http(s) URL.`,
  },
  {
    name: "category",
    required: false,
    rule: "A category slug for this row only. Overrides the file's category.",
  },
];

/** One foldable part of the guide. */
function Section({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group border-border border-t-2 pt-3">
      <summary className="pixel-label hover:text-primary flex cursor-pointer list-none items-center gap-2 text-sm outline-offset-2 [&::-webkit-details-marker]:hidden">
        <ChevronRightIcon
          className="pixelated size-6 transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        {title}
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

/**
 * How to write an import file, under the uploader. The example and the field
 * rules start open, and fold away once a file is picked (`collapsed`), so the
 * preview isn't pushed down; the category slugs stay open.
 */
export function ImportFormatGuide({ collapsed = false }: { collapsed?: boolean }) {
  const { data: categories } = useContributeCategories();

  return (
    <PixelFrame
      title="format.v1"
      actions={
        <Button
          size="xs"
          variant="ghost"
          onClick={() => downloadJson(IMPORT_EXAMPLE, "devquiz-example.json")}
        >
          <DownloadIcon />
          Example
        </Button>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p>
          One JSON file holds up to {MAX_IMPORT_ROWS} questions. Set <code>category</code> on the
          file (or on a row) to one of the slugs below; to fill a brand-new category, propose it
          first and import from its page instead. Rows that break a rule, or repeat a question
          already in the bank, are listed with the reason and skipped. Only the valid ones are sent
          for review.
        </p>

        {/* Remounting on `collapsed` re-applies each section's starting state. */}
        <div key={String(collapsed)} className="flex flex-col gap-3">
          <Section title="Example file" defaultOpen={!collapsed}>
            <CodeBlock lang="json" source={JSON.stringify(IMPORT_EXAMPLE, null, 2)} />
          </Section>

          <Section title="Field rules" defaultOpen={!collapsed}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">Field</TableHead>
                  <TableHead>Rules</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {FIELDS.map((field) => (
                  <TableRow key={field.name}>
                    <TableCell className="align-top font-mono text-xs">
                      {field.name}
                      {!field.required && (
                        <span className="text-muted-foreground block font-sans">optional</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal">{field.rule}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>

          <Section title="Category slugs" defaultOpen>
            <ul className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.id}>
                  <code className="bg-muted border-border border-2 px-2 py-0.5" title={c.name}>
                    {c.slug}
                  </code>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </PixelFrame>
  );
}
