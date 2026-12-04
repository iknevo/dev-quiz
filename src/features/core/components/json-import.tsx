"use client";

import type { ImportPreview } from "../server/questions.service";
import { cn } from "cn";
import { useRef, useState } from "react";

import { PixelFrame } from "@/components/common/pixel-frame";
import { UploadIcon } from "@/components/icons";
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
 * Drop zone, server-side check and preview table for a v1 JSON file. The
 * caller decides what committing means (insert or submit for review) by
 * rendering `footer` under the preview.
 */
export function JsonImport({
  check,
  footer,
  hint = "Each row is validated and checked for duplicates first.",
}: {
  check: (file: unknown) => Promise<ImportPreview>;
  footer: (state: JsonImportState) => React.ReactNode;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<unknown>(null);
  const [result, setResult] = useState<ImportPreview | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [show, setShow] = useState<RowStatus | "all">("all");
  const [dragging, setDragging] = useState(false);

  const reset = () => {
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

    setChecking(true);
    try {
      setResult(await check(json));
      setFile(json);
    } catch (error) {
      setFileError(errorMessage(error));
    } finally {
      setChecking(false);
    }
  };

  const rows = result?.rows.filter((r) => show === "all" || r.status === show) ?? [];

  return (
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
          {checking ? "Checking…" : (fileName ?? "Drop a .json file or click to pick")}
        </span>
        <span className="text-muted-foreground text-sm">{hint}</span>
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(event) => void load(event.target.files?.[0])}
        />
      </label>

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
