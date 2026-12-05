/**
 * What `bun run db:seed` loads: one pack per track (`<track>/index.ts`), each
 * with its categories and v1 import files. Pure data, so the seed test can
 * check it without a database. How new questions are written: AUTHORING.md.
 */
import { backend } from "./backend";
import { cs } from "./cs";
import { data } from "./data";
import { databases } from "./databases";
import { devops } from "./devops";
import { flutter } from "./flutter";
import { frontend } from "./frontend";
import type { SeedPack } from "./pack";
import { reactNative } from "./react-native";
import { rust } from "./rust";
import { webdev } from "./webdev";

export type { SeedCategory, SeedFile, SeedPack } from "./pack";

/** In display order. New packs go at the end so existing `order`s stay put. */
export const PACKS: SeedPack[] = [
  webdev,
  frontend,
  flutter,
  reactNative,
  databases,
  data,
  backend,
  devops,
  cs,
  rust,
];

export const TRACKS = PACKS.map((p) => p.track);

export const CATEGORIES = PACKS.flatMap((p) => p.categories);

/** Question files, each naming its category by slug. */
export const SEED_FILES = PACKS.flatMap((p) => p.files);
