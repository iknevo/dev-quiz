"use client";

import type { ImportPreview } from "../server/questions.service";
import { cn } from "cn";
import { useId, useRef, useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { CloseIcon, FileTextIcon, UploadIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { errorMessage } from "@/utils/toast-error";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

type RowStatus = "valid" | "invalid" | "duplicate";

const STATUS_VARIANT = { valid: "success", invalid: "destructive", duplicate: "accent" } as const;

export type JsonImportState = {
  /** The parsed file, to send again when committing (the server re-checks it). */
  file: unknown;
  preview: ImportPreview;
};

/**
 * Drop zone, server-side check and preview table for a v1 JSON file. Once a
 * file is picked, the drop zone becomes a bar with its name and Replace and
 * Remove buttons. The caller decides what committing means (insert or submit
 * for review) by rendering `footer` under the preview.
 */
export function JsonImport({
  check,
  footer,
  hint = "Each row is validated and checked for duplicates first.",
  onPickedChange,
}: {
  check: (file: unknown) => Promise<ImportPreview>;
  footer: (state: JsonImportState) => React.ReactNode;
  hint?: string;
  /** Called with `true` when a file is picked and `false` when it's removed. */
  onPickedChange?: (picked: boolean) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  // Bumped on every pick and removal, so a check that finishes late is dropped.
  const attempt = useRef(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<unknown>(null);
  const [result, setResult] = useState<ImportPreview | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [show, setShow] = useState<RowStatus | "all">("all");
  const [dragging, setDragging] = useState(false);

  const reset = () => {
    attempt.current += 1;
    setFile(null);
    setFileName(null);
    setResult(null);
    setFileError(null);
    setShow("all");
    if (inputRef.current) inputRef.current.value = "";
  };

  const load = async (picked: File | undefined) => {
    if (!picked) return;

    reset();
    const current = attempt.current;

    setFileName(picked.name);
    onPickedChange?.(true);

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

    setChecking(true);
    try {
      const preview = await check(json);

      if (current !== attempt.current) return;
      setResult(preview);
      setFile(json);
    } catch (error) {
      if (current === attempt.current) setFileError(errorMessage(error));
    } finally {
      if (current === attempt.current) setChecking(false);
    }
  };

  const remove = () => {
    reset();
    setChecking(false);
    onPickedChange?.(false);
    // The bar (and the button that had focus) is gone: keep focus on the picker.
    inputRef.current?.focus();
  };

  const dropHandlers = {
    onDragOver: (event: React.DragEvent) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      setDragging(false);
      void load(event.dataTransfer.files[0]);
    },
  };

  const rows = result?.rows.filter((r) => show === "all" || r.status === show) ?? [];

  return (
    <>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/json,.json"
        className="peer sr-only"
        onChange={(event) => void load(event.target.files?.[0])}
      />

      {fileName === null ? (
        <label
          htmlFor={inputId}
          {...dropHandlers}
          className={cn(
            "border-border hover:bg-muted peer-focus-visible:outline-ring flex cursor-pointer flex-col items-center gap-3 border-2 border-dashed px-6 py-10 text-center peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
            dragging && "border-primary bg-muted"
          )}
        >
          <UploadIcon className="pixelated size-12" aria-hidden="true" />
          <span className="pixel-label text-sm">Drop a .json file or click to pick</span>
          <span className="text-muted-foreground text-sm">{hint}</span>
        </label>
      ) : (
        <div
          {...dropHandlers}
          className={cn(
            "border-border bg-card flex flex-wrap items-center gap-x-3 gap-y-2 border-2 px-3 py-2",
            dragging && "border-primary bg-muted border-dashed"
          )}
        >
          <FileTextIcon className="pixelated size-6 shrink-0" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-mono text-sm">{fileName}</span>
            <span className="text-muted-foreground text-xs" aria-live="polite">
              {checking
                ? "Checking…"
                : result
                  ? `${result.rows.length} row(s) · ${result.counts.valid} valid`
                  : fileError
                    ? "Couldn't read this file"
                    : null}
            </span>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
              <UploadIcon />
              Replace
            </Button>
            <Button size="sm" variant="ghost" onClick={remove} aria-label={`Remove ${fileName}`}>
              <CloseIcon />
              Remove
            </Button>
          </div>
        </div>
      )}

      {fileError && (
        <p role="alert" className="border-destructive text-destructive-strong border-2 px-3 py-2">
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

            {footer({ file, preview: result })}
          </div>
        </PixelFrame>
      )}
    </>
  );
}
