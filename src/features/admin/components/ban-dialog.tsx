"use client";

import { useState } from "react";

import { OptionSelect } from "@/components/common/option-select";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const DURATIONS = [
  { value: "1", label: "1 day" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "forever", label: "Until lifted" },
] as const;

export function BanDialog({
  open,
  onOpenChange,
  userName,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string;
  pending?: boolean;
  onConfirm: (input: { reason: string; days: number | null }) => void;
}) {
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState<string>("7");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm({ reason, days: duration === "forever" ? null : Number(duration) });
          }}
        >
          <DialogHeader>
            <DialogTitle>Ban {userName}?</DialogTitle>
            <DialogDescription>
              They&apos;re signed out everywhere and can&apos;t sign in until the ban ends.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="ban-reason">Reason (shown to admins)</FieldLabel>
            <Input
              id="ban-reason"
              maxLength={200}
              placeholder="Spam, abuse…"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ban-duration">Duration</FieldLabel>
            <OptionSelect
              id="ban-duration"
              label="Duration"
              value={duration}
              onChange={(value) => setDuration(value ?? "7")}
              options={DURATIONS}
              className="w-full"
            />
          </Field>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" variant="destructive" disabled={pending}>
              Ban
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
