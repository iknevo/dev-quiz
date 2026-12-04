"use client";

import { useAdminTracks, useTrackMutations } from "../hooks/use-admin-tracks";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

import { TrackDialog } from "./track-dialog";
import { CategoryIcon } from "@/features/core/components/category-icon";
import type { TrackWithCounts } from "@/features/core/types/content.types";
import { toastError } from "@/utils/toast-error";

/** Tracks group categories; each published one is a section on /play with its own mixed quiz. */
export function TracksManager() {
  const { data: tracks, isFetching, refetch } = useAdminTracks();
  const { setPublished, move, remove } = useTrackMutations();
  const [editing, setEditing] = useState<TrackWithCounts | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<TrackWithCounts | null>(null);

  const openForm = (track: TrackWithCounts | null) => {
    setEditing(track);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      await remove.mutateAsync({ id: deleting.id });
      toast.add({ type: "success", title: "Track deleted", description: deleting.name });
      setDeleting(null);
    } catch (error) {
      toastError("Couldn't delete the track", error);
    }
  };

  return (
    <>
      <PageHeader
        title="Tracks"
        description="Groups of related categories, like Web development or Data. A mixed quiz only draws from one track."
        actions={
          <Button onClick={() => openForm(null)}>
            <PlusIcon />
            New track
          </Button>
        }
      />

      <PixelFrame
        title={`tracks.db · ${tracks.length}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {tracks.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground">No tracks yet. Every category needs one.</p>
            <Button variant="outline" onClick={() => openForm(null)}>
              <PlusIcon />
              Create the first one
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Order</TableHead>
                <TableHead>Track</TableHead>
                <TableHead className="text-right">Categories</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tracks.map((track, i) => (
                <TableRow key={track.id}>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${track.name} up`}
                        disabled={i === 0 || move.isPending}
                        onClick={() => move.mutate({ id: track.id, direction: "up" })}
                      >
                        <ChevronUpIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${track.name} down`}
                        disabled={i === tracks.length - 1 || move.isPending}
                        onClick={() => move.mutate({ id: track.id, direction: "down" })}
                      >
                        <ChevronDownIcon />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <CategoryIcon icon={track.icon} color={track.color} />
                      <div className="min-w-0">
                        <p className="font-medium">{track.name}</p>
                        <p className="text-muted-foreground font-mono text-xs">
                          ?track={track.slug}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <Link href="/admin/categories" className="underline-offset-4 hover:underline">
                      {track.categoryCount}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Switch
                      aria-label={`Publish ${track.name}`}
                      checked={track.isPublished}
                      disabled={setPublished.isPending}
                      onCheckedChange={(isPublished) =>
                        setPublished.mutate(
                          { id: track.id, isPublished },
                          { onError: (error) => toastError("Couldn't update", error) }
                        )
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${track.name}`}
                        onClick={() => openForm(track)}
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${track.name}`}
                        onClick={() => setDeleting(track)}
                      >
                        <TrashIcon />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </PixelFrame>

      <TrackDialog open={formOpen} onOpenChange={setFormOpen} track={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "track"}?`}
        description={
          deleting?.categoryCount
            ? `It still has ${deleting.categoryCount} categor${deleting.categoryCount === 1 ? "y" : "ies"}. Move them to another track first.`
            : "This can't be undone."
        }
        confirmLabel="Delete"
        pending={remove.isPending}
        onConfirm={confirmDelete}
      />
    </>
  );
}
