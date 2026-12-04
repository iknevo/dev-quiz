import { z } from "zod";

import { CATEGORY_COLORS, CATEGORY_ICONS } from "./content.constants";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .min(2, "At least 2 characters")
  .max(40, "At most 40 characters")
  .regex(SLUG_PATTERN, "Lowercase letters, digits and single dashes");

/** Slugs taken by fixed routes under /play (the mixed quiz lives at /play/mix). */
export const RESERVED_SLUGS = ["mix"];

const groupFields = {
  name: z.string().trim().min(2, "At least 2 characters").max(40, "At most 40 characters"),
  slug: slugSchema.refine((slug) => !RESERVED_SLUGS.includes(slug), "That slug is reserved"),
  description: z.string().trim().max(200, "At most 200 characters").default(""),
  icon: z.enum(CATEGORY_ICONS),
  color: z.enum(CATEGORY_COLORS),
  isPublished: z.boolean().default(false),
};

/** What an admin submits when creating or editing a track. */
export const trackInputSchema = z.object(groupFields);

export type TrackInput = z.input<typeof trackInputSchema>;
export type TrackValues = z.output<typeof trackInputSchema>;

/** What an admin submits when creating or editing a category. */
export const categoryInputSchema = z.object({
  ...groupFields,
  trackId: z.string().regex(/^[a-f\d]{24}$/i, "Pick a track"),
});

export type CategoryInput = z.input<typeof categoryInputSchema>;
export type CategoryValues = z.output<typeof categoryInputSchema>;

/** "React Hooks!" → "react-hooks" */
export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\.js\b/g, "js")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}
