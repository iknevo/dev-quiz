"use client";

import { cn } from "cn";
import { useState } from "react";

import { UserIcon } from "@/components/icons";

/**
 * The user's profile picture. With no picture, or if it fails to load, it shows
 * a pixel user icon instead. Decorative: the surrounding control carries the
 * user's name.
 */
export function UserAvatar({ image, className }: { image?: string | null; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(image) && failedSrc !== image;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-accent text-accent-foreground flex size-full items-center justify-center overflow-hidden",
        className
      )}
    >
      {showImage ? (
        // Provider avatars are small remote images, drawn pixelated to match the theme.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image!}
          alt=""
          referrerPolicy="no-referrer"
          className="pixelated size-full object-cover"
          onError={() => setFailedSrc(image ?? null)}
          // A server-rendered <img> can fail before React attaches onError, so check on mount too.
          ref={(el) => {
            if (el?.complete && el.naturalWidth === 0) setFailedSrc(image ?? null);
          }}
        />
      ) : (
        <UserIcon className="size-6" />
      )}
    </span>
  );
}
