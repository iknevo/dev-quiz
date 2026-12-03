"use client";

import { useImportMutations } from "../hooks/use-admin-questions";
import { downloadJson } from "../utils/download-json";
import { errorMessage } from "../utils/toast-error";
import { cn } from "cn";
import Link from "next/link";
import { useRef, useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { DownloadIcon, UploadIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { AdminPageHeader } from "./admin-page-header";
import { MAX_IMPORT_ROWS } from "@/features/core/types/content.constants";
import { useSfx } from "@/hooks/use-sfx";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const EXAMPLE = {
  version: 1,
  category: "react",
  questions: [
    {
      type: "single",
      prompt: "What does this component render first?",
      code: {
        lang: "tsx",
        source: "function App() {\n  const [n] = useState(() => 1 + 1);\n  return <p>{n}</p>;\n}",
      },
      options: ["1", "2", "undefined", "Nothing, it throws"],
      correct: [1],
      explanation: "A function passed to `useState` runs once, on the first render.",
      difficulty: "easy",
      tags: ["hooks", "state"],
    },
  ],
};

type Preview = ReturnType<typeof useImportMutations>["preview"]["data"];
type RowStatus = "valid" | "invalid" | "duplicate";

const STATUS_VARIANT = { valid: "success", invalid: "destructive", duplicate: "accent" } as const;

export function ImportWizard() {
  const { play } = useSfx();
  const { preview, commit } = useImportMutations();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<unknown>(null);
  const [result, setResult] = useState<Preview | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [publish, setPublish] = useState(false);
  const [show, setShow] = useState<RowStatus | "all">("all");
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    setFile(null);
    setFileName(null);
    setResult(null);
    setFileError(null);
    setShow("all");
    commit.reset();
    if (inputRef.current) inputRef.current.value = "";
  };

  const load = async (picked: File | undefined) => {
    if (!picked) return;

    reset();
    setFileName(picked.name);

    if (picked.size > MAX_FILE_BYTES) {
      setFileError("The file is over 5 MB.");

      return;
    }

    let json: unknown;

    try {
      json = JSON.parse(await picked.text());
    } catch {
      setFileError("That isn't valid JSON.");

      return;
    }

    try {
      setResult(await preview.mutateAsync({ file: json }));
      setFile(json);
    } catch (error) {
      setFileError(errorMessage(error));
    }
  };

  const onCommit = async () => {
    try {
      await commit.mutateAsync({ file, publish });
      play("finish");
    } catch (error) {
      setFileError(errorMessage(error));
    }
  };

  const rows = result?.rows.filter((r) => show === "all" || r.status === show) ?? [];

  return (
    <>
      <AdminPageHeader
        title="Import questions"
        description={`Upload a v1 JSON file (up to ${MAX_IMPORT_ROWS} questions). Nothing is saved until you confirm.`}
        actions={
          <Button variant="outline" onClick={() => downloadJson(EXAMPLE, "devquiz-example.json")}>
            <DownloadIcon />
            Example file
          </Button>
        }
      />

      {commit.data ? (
        <PixelFrame title="import.done" tone="success">
          <div className="flex flex-col items-start gap-4">
            <p className="text-lg">
              Imported <strong>{commit.data.inserted}</strong> question(s) as{" "}
              {publish ? "published" : "drafts"}.
              {commit.data.skipped > 0 && ` Skipped ${commit.data.skipped}.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={publish ? "/admin/questions" : "/admin/questions?status=draft"}
                className={buttonVariants()}
              >
                View questions
              </Link>
              <Button variant="outline" onClick={reset}>
                Import another file
              </Button>
            </div>
          </div>
        </PixelFrame>
      ) : (
        <>
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void load(event.dataTransfer.files[0]);
            }}
            className={cn(
              "border-border hover:bg-muted flex cursor-pointer flex-col items-center gap-3 border-2 border-dashed px-6 py-10 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
              dragging && "border-primary bg-muted"
            )}
          >
            <UploadIcon className="pixelated size-12" aria-hidden="true" />
            <span className="pixel-label text-sm">
              {preview.isPending ? "Checking…" : (fileName ?? "Drop a .json file or click to pick")}
            </span>
            <span className="text-muted-foreground text-sm">
              Each row is validated and checked for duplicates first.
            </span>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => void load(event.target.files?.[0])}
            />
          </label>

          {fileError && (
            <p
              role="alert"
              className="border-destructive text-destructive-strong border-2 px-3 py-2"
            >
              {fileError}
            </p>
          )}

          {result && (
            <PixelFrame
              title={`preview · ${result.rows.length} row(s)`}
              actions={
                <div className="flex flex-wrap gap-1" role="group" aria-label="Show rows">
                  {(["all", "valid", "invalid", "duplicate"] as const).map((key) => (
                    <Button
                      key={key}
                      size="xs"
                      variant={show === key ? "default" : "ghost"}
                      aria-pressed={show === key}
                      onClick={() => setShow(key)}
                    >
                      {key} {key === "all" ? result.rows.length : result.counts[key]}
                    </Button>
                  ))}
                </div>
              }
            >
              <div className="flex flex-col gap-4">
                <div className="max-h-[28rem] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Prompt</TableHead>
                        <TableHead className="hidden md:table-cell">Category</TableHead>
                        <TableHead>Problems</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row) => (
                        <TableRow key={row.index}>
                          <TableCell className="tabular-nums">{row.index + 1}</TableCell>
                          <TableCell>
                            <Badge variant={STATUS_VARIANT[row.status]}>{row.status}</Badge>
                          </TableCell>
                          <TableCell className="max-w-xs whitespace-normal">
                            <span className="line-clamp-2">
                              {row.prompt || <em className="text-muted-foreground">no prompt</em>}
                            </span>
                          </TableCell>
                          <TableCell className="hidden font-mono text-xs md:table-cell">
                            {row.category ?? "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground max-w-sm text-xs whitespace-normal">
                            {row.errors.join(" · ") || "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2">
                    <Checkbox checked={publish} onCheckedChange={setPublish} />
                    Publish immediately
                  </label>
                  <Button
                    className="ml-auto"
                    disabled={result.counts.valid === 0 || commit.isPending}
                    onClick={onCommit}
                  >
                    Import {result.counts.valid} valid question(s)
                  </Button>
                </div>
              </div>
            </PixelFrame>
          )}
        </>
      )}
    </>
  );
}
