"use client";

import { useBookmarkIds, useToggleBookmark } from "../hooks/use-bookmarks";

import { BookmarkIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { useSfx } from "@/hooks/use-sfx";

/** Save a question for later. Signed-in players only: don't render it for guests. */
export function BookmarkToggle({ questionId }: { questionId: string }) {
  const { play } = useSfx();
  const { data: ids } = useBookmarkIds();
  const toggle = useToggleBookmark();
  const saved = ids?.includes(questionId) ?? false;

  const onClick = () => {
    play("select");
    toggle.mutate(
      { questionId },
      {
        onSuccess: ({ bookmarked }) =>
          toast.add({
            type: "success",
            title: bookmarked ? "Saved for later" : "Removed from saved",
          }),
        onError: (error) =>
          toast.add({ type: "error", title: "Couldn't save", description: error.message }),
      }
    );
  };

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved questions" : "Save question for later"}
      title={saved ? "Saved" : "Save for later"}
      disabled={!ids}
      onClick={onClick}
      className={saved ? "text-accent" : undefined}
    >
      <BookmarkIcon />
    </Button>
  );
}
