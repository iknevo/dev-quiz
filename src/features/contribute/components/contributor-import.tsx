"use client";

import { useSubmissionMutations } from "../hooks/use-contribute";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { ImportFormatGuide } from "./import-format-guide";
import { JsonImport } from "@/features/core/components/json-import";
import { useNavigate } from "@/hooks/use-navigate";
import { useSfx } from "@/hooks/use-sfx";
import { toastError } from "@/utils/toast-error";

/**
 * Upload, check, then send the valid rows for review as one submission. The
 * format guide sits below, folded while a file is picked.
 */
export function ContributorImport() {
  const navigate = useNavigate();
  const { play } = useSfx();
  const { importPreview, submitImport } = useSubmissionMutations();
  const [picked, setPicked] = useState(false);

  return (
    <>
      <JsonImport
        onPickedChange={setPicked}
        check={(file) => importPreview.mutateAsync({ file })}
        footer={({ file, preview }) => (
          <div className="flex justify-end">
            <Button
              disabled={preview.counts.valid === 0 || submitImport.isPending}
              onClick={() =>
                submitImport.mutate(
                  { file },
                  {
                    onSuccess: ({ id, submitted, skipped }) => {
                      play("finish");
                      toast.add({
                        type: "success",
                        title: `Sent ${submitted} question(s) for review`,
                        description: skipped ? `Skipped ${skipped}.` : undefined,
                      });
                      navigate(`/contribute/submissions/${id}`);
                    },
                    onError: (error) => toastError("Couldn't submit the file", error),
                  }
                )
              }
            >
              Submit {preview.counts.valid} valid question(s)
            </Button>
          </div>
        )}
      />
      <ImportFormatGuide collapsed={picked} />
    </>
  );
}
