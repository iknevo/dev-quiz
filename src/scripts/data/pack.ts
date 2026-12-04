/**
 * A seed pack is one track's worth of seed data: the track, its categories, its
 * question files, and the rules `seed-data.test.ts` holds its questions to.
 * Pure data, so the seed test can check it without a database.
 */
import type { CategoryValues, TrackValues } from "@/features/core/types/category.schema";

/** A seeded category names its track by slug. */
export type SeedCategory = Omit<CategoryValues, "trackId"> & { track: string };

/** One v1 import file. Its `category` is a slug from the same pack. */
export type SeedFile = {
  name: string;
  data: unknown;
  /**
   * Written before AUTHORING.md: exempt from the tag vocabulary, reference
   * hosts and answer-balance rules.
   */
  legacy?: boolean;
};

export type SeedPack = {
  track: TrackValues;
  /** In display order within the track. New ones go at the end so existing `order`s stay put. */
  categories: SeedCategory[];
  files: SeedFile[];
  /** Per category slug: the tags its questions may use. Weak topics group by tag, so keep them few and stable. */
  tags: Record<string, readonly string[]>;
  /** Hosts (subdomains included) that reference links may point at: official docs only. */
  referenceHosts: readonly string[];
};

/** Fill in each category's track slug. */
export function definePack(pack: {
  track: TrackValues;
  categories: Omit<SeedCategory, "track">[];
  files: SeedFile[];
  tags: Record<string, readonly string[]>;
  referenceHosts: readonly string[];
}): SeedPack {
  return {
    ...pack,
    categories: pack.categories.map((c) => ({ ...c, track: pack.track.slug })),
  };
}
