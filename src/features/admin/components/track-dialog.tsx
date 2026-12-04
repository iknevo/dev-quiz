"use client";

import { useTrackMutations } from "../hooks/use-admin-tracks";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

import { CategoryFields, EMPTY_GROUP } from "@/features/core/components/category-fields";
import {
  type TrackInput,
  type TrackValues,
  trackInputSchema,
} from "@/features/core/types/category.schema";
import type { Track } from "@/features/core/types/content.types";
import { toastError } from "@/utils/toast-error";

export function TrackDialog({
  open,
  onOpenChange,
  track,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this track; omit to create one. */
  track?: Track | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Keyed so the form resets whenever a different track opens. */}
        {open && (
          <TrackForm key={track?.id ?? "new"} track={track} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TrackForm({ track, onDone }: { track?: Track | null; onDone: () => void }) {
  const { create, update } = useTrackMutations();
  const form = useForm<TrackInput, unknown, TrackValues>({
    resolver: zodResolver(trackInputSchema),
    defaultValues: track
      ? {
          name: track.name,
          slug: track.slug,
          description: track.description,
          icon: track.icon,
          color: track.color,
          isPublished: track.isPublished,
        }
      : EMPTY_GROUP,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (track) await update.mutateAsync({ id: track.id, values });
      else await create.mutateAsync(values);
    } catch (error) {
      toastError(track ? "Couldn't save the track" : "Couldn't create the track", error);

      return;
    }
    toast.add({
      type: "success",
      title: track ? "Track saved" : "Track created",
      description: values.name,
    });
    onDone();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{track ? "Edit track" : "New track"}</DialogTitle>
        <DialogDescription>
          A track groups related categories. Players see each published track as a section on the
          play screen, with its own mixed quiz.
        </DialogDescription>
      </DialogHeader>

      <CategoryFields
        form={form}
        slugTouched={Boolean(track)}
        showPublished
        slugHint="Used in its mixed quiz's link (/play/mix?track=…)."
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {track ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </form>
  );
}
