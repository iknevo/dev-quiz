"use client";

import { useReportQuestion } from "../hooks/use-report-question";
import { REPORT_REASONS, REPORT_REASON_LABELS, type ReportReason } from "../types/report.types";
import { useState } from "react";

import { FlagIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

/**
 * A flag button that reports a question to the admins. Only for signed-in
 * players who have answered it: the server refuses anyone else.
 */
export function ReportQuestion({ questionId }: { questionId: string }) {
  const report = useReportQuestion();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [note, setNote] = useState("");
  const needsNote = reason === "other" && note.trim() === "";

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      report.reset();
      setReason("wrong_answer");
      setNote("");
    }
  };

  const submit = () => {
    report.mutate(
      { questionId, reason, note },
      {
        onSuccess: () => {
          setOpen(false);
          toast.add({
            type: "success",
            title: "Thanks for the report",
            description: "An admin will take a look.",
          });
        },
      }
    );
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Report a problem with this question"
        title="Report a problem"
        onClick={() => onOpenChange(true)}
      >
        <FlagIcon />
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report this question</DialogTitle>
            <DialogDescription>
              Spotted a mistake? Tell us what&apos;s wrong and an admin will fix it.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <RadioGroup
              aria-label="What's wrong?"
              value={reason}
              onValueChange={(value) => setReason(value as ReportReason)}
            >
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value={r} />
                  {REPORT_REASON_LABELS[r]}
                </label>
              ))}
            </RadioGroup>
            <Field data-invalid={report.error ? true : undefined}>
              <FieldLabel htmlFor={`report-note-${questionId}`}>
                Details {reason === "other" ? "" : "(optional)"}
              </FieldLabel>
              <Textarea
                id={`report-note-${questionId}`}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Option B is also correct because…"
              />
              <FieldError errors={report.error ? [{ message: report.error.message }] : []} />
            </Field>
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button disabled={report.isPending || needsNote} onClick={submit}>
              {report.isPending ? "Sending…" : "Send report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
