import type { AttemptDoc } from "../types/attempt-doc.types";
import type { CategoryColor, CategoryIconKey } from "../types/content.constants";
import type { CategoryDoc, TrackDoc } from "../types/content.types";

/** How an attempt is shown in the quiz HUD, on results and in history. */
export type AttemptLabel = {
  /** The category to replay, or "" for a mixed quiz or an unlimited review. */
  slug: string;
  /** A mixed quiz's track to replay; "" when there's none (older mixed quizzes, deleted tracks). */
  trackSlug?: string;
  name: string;
  icon: CategoryIconKey;
  color: CategoryColor;
};

type LabelledAttempt = Pick<AttemptDoc, "mode" | "categoryId" | "tag" | "reviewSource">;
type LabelCategory = Pick<CategoryDoc, "slug" | "name" | "icon" | "color">;
type LabelTrack = Pick<TrackDoc, "slug" | "name" | "icon" | "color">;

/**
 * One place for every kind of attempt: a category quiz, a mixed quiz, a
 * review of mistakes or of saved questions, each optionally narrowed to a tag.
 * `category` is the attempt's category and `track` a mixed quiz's track, if
 * they still exist.
 */
export function attemptLabel(
  attempt: LabelledAttempt,
  category: LabelCategory | null,
  track: LabelTrack | null = null
): AttemptLabel {
  const tag = attempt.tag ? ` · #${attempt.tag}` : "";

  if (attempt.mode === "review") {
    const saved = attempt.reviewSource === "bookmarks";
    const prefix = saved ? "Saved" : "Review";

    return {
      slug: category?.slug ?? "",
      name: category
        ? `${prefix} · ${category.name}`
        : saved
          ? "Saved questions"
          : "Review mistakes",
      icon: saved ? "book" : "target",
      color: category?.color ?? "sw-3",
    };
  }

  if (!attempt.categoryId) {
    return track
      ? {
          slug: "",
          trackSlug: track.slug,
          name: `Mixed · ${track.name}${tag}`,
          icon: track.icon,
          color: track.color,
        }
      : { slug: "", trackSlug: "", name: `Mixed${tag}`, icon: "grid", color: "sw-5" };
  }

  if (!category) return { slug: "", name: "Removed category", icon: "code", color: "sw-10" };

  return {
    slug: category.slug,
    name: `${category.name}${tag}`,
    icon: category.icon,
    color: category.color,
  };
}
