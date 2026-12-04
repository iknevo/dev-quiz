import {
  WEAK_TOPIC_BELOW,
  WEAK_TOPIC_MIN_ANSWERS,
  type WeakTopic,
} from "../types/user-stats.types";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedProgress } from "@/components/common/segmented-progress";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

/** The player's least accurate topics, each with a link to practice it. */
export function WeakTopicsList({
  topics,
  links = true,
}: {
  topics: WeakTopic[];
  /** False on admin views of another user. */
  links?: boolean;
}) {
  // Name the track only when topics come from more than one.
  const showTrack = new Set(topics.map((t) => t.track.slug)).size > 1;

  return (
    <PixelFrame title="weak spots">
      {topics.length === 0 ? (
        <p className="text-muted-foreground py-2 text-sm">
          No weak spots. A topic shows up here once you&apos;ve answered it {WEAK_TOPIC_MIN_ANSWERS}
          + times and scored under {WEAK_TOPIC_BELOW}%.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {topics.map((t) => (
            <li key={`${t.track.slug}/${t.tag}`} className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="pixel-label text-sm">
                    #{t.tag}
                    {showTrack && (
                      <span className="text-muted-foreground font-sans text-xs normal-case">
                        {" "}
                        · {t.track.name}
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {t.accuracy}% of {t.answered} answers
                  </span>
                </div>
                <SegmentedProgress
                  label={`#${t.tag} accuracy`}
                  value={t.accuracy}
                  max={100}
                  segments={20}
                  tone="warning"
                />
              </div>
              {links && (
                <Link
                  href={`/play/mix?track=${encodeURIComponent(t.track.slug)}&tag=${encodeURIComponent(t.tag)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  aria-label={`Practice #${t.tag}`}
                >
                  <PlayIcon />
                  Practice
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </PixelFrame>
  );
}
