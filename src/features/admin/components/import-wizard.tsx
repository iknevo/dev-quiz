"use client";

import { useImportMutations } from "../hooks/use-admin-questions";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { DownloadIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import { JsonImport } from "@/features/core/components/json-import";
import { MAX_IMPORT_ROWS } from "@/features/core/types/content.constants";
import { IMPORT_EXAMPLE } from "@/features/core/utils/import-example";
import { useSfx } from "@/hooks/use-sfx";
import { downloadJson } from "@/utils/download-json";
import { errorMessage } from "@/utils/toast-error";

export function ImportWizard() {
  const { play } = useSfx();
  const { preview, commit } = useImportMutations();
  const [publish, setPublish] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        title="Import questions"
        description={`Upload a v1 JSON file (up to ${MAX_IMPORT_ROWS} questions). Nothing is saved until you confirm.`}
        actions={
          <Button
            variant="outline"
            onClick={() => downloadJson(IMPORT_EXAMPLE, "devquiz-example.json")}
          >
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
              <Button variant="outline" onClick={() => commit.reset()}>
                Import another file
              </Button>
            </div>
          </div>
        </PixelFrame>
      ) : (
        <JsonImport
          check={(file) => {
            setCommitError(null);

            return preview.mutateAsync({ file });
          }}
          footer={({ file, preview: result }) => (
            <>
              {commitError && (
                <p role="alert" className="text-destructive-strong text-sm">
                  {commitError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2">
                  <Checkbox checked={publish} onCheckedChange={setPublish} />
                  Publish immediately
                </label>
                <Button
                  className="ml-auto"
                  disabled={result.counts.valid === 0 || commit.isPending}
                  onClick={async () => {
                    try {
                      await commit.mutateAsync({ file, publish });
                      play("finish");
                    } catch (error) {
                      setCommitError(errorMessage(error));
                    }
                  }}
                >
                  Import {result.counts.valid} valid question(s)
                </Button>
              </div>
            </>
          )}
        />
      )}
    </>
  );
}
