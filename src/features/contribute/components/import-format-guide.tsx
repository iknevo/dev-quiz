"use client";

import { useContributeCategories } from "../hooks/use-contribute";

import { CodeBlock } from "@/components/common/code-block";
import { PixelFrame } from "@/components/common/pixel-frame";
import { DownloadIcon } from "@/components/icons";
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

/** How to write an import file, next to the uploader. */
export function ImportFormatGuide() {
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
      <div className="flex flex-col gap-4 text-sm">
        <p>
          One JSON file holds up to {MAX_IMPORT_ROWS} questions. Set <code>category</code> on the
          file (or on a row) to one of the slugs below; to fill a brand-new category, propose it
          first and import from its page instead.
        </p>
        <CodeBlock lang="json" source={JSON.stringify(IMPORT_EXAMPLE, null, 2)} />

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Field</TableHead>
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

        <div className="flex flex-col gap-2">
          <p className="pixel-label text-xs">Category slugs</p>
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.id}>
                <code className="bg-muted border-border border-2 px-2 py-0.5" title={c.name}>
                  {c.slug}
                </code>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-muted-foreground">
          Rows that break a rule, or repeat a question already in the bank, are listed with the
          reason and skipped. Only the valid ones are sent for review.
        </p>
      </div>
    </PixelFrame>
  );
}
