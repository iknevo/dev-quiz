/**
 * What `bun run db:seed` loads: the categories, then one v1 import file per
 * category. Pure data, so the seed test can check it without a database.
 */
import h5bpCss from "./h5bp/css.json";
import h5bpHtml from "./h5bp/html.json";
import h5bpJavascript from "./h5bp/javascript.json";
import h5bpNetwork from "./h5bp/network.json";
import h5bpPerformance from "./h5bp/performance.json";
import h5bpTesting from "./h5bp/testing.json";
import h5bpWeb from "./h5bp/web.json";
import reactLegacy from "./react-legacy.json";
import type { CategoryValues, TrackValues } from "@/features/core/types/category.schema";
import { DEFAULT_TRACK } from "@/features/core/utils/migrate-tracks";

/** In display order. New tracks go at the end so existing `order`s stay put. */
export const TRACKS: TrackValues[] = [DEFAULT_TRACK];

/** A seeded category names its track by slug. */
export type SeedCategory = Omit<CategoryValues, "trackId"> & { track: string };

/** In display order within their track. New categories go at the end so existing `order`s stay put. */
export const CATEGORIES: SeedCategory[] = [
  {
    name: "React",
    slug: "react",
    track: "webdev",
    description: "Components, props, state, hooks and effects.",
    icon: "code",
    color: "sw-10",
    isPublished: true,
  },
  {
    name: "Next.js",
    slug: "nextjs",
    track: "webdev",
    description: "Routing, Server Components, caching and data fetching.",
    icon: "zap",
    color: "sw-11",
    isPublished: false,
  },
  {
    name: "Frontend",
    slug: "frontend",
    track: "webdev",
    description: "HTML, CSS, the DOM, accessibility and browser APIs.",
    icon: "layout",
    color: "sw-4",
    isPublished: false,
  },
  {
    name: "Backend",
    slug: "backend",
    track: "webdev",
    description: "HTTP, APIs, databases, auth and caching.",
    icon: "database",
    color: "sw-6",
    isPublished: false,
  },
  // From h5bp's Front-end Developer Interview Questions (see h5bp/README.md).
  {
    name: "HTML",
    slug: "html",
    track: "webdev",
    description: "Documents, semantics, scripts, images, storage and i18n.",
    icon: "code",
    color: "sw-3",
    isPublished: true,
  },
  {
    name: "CSS",
    slug: "css",
    track: "webdev",
    description: "Specificity, the box model, layout, positioning and responsive design.",
    icon: "layout",
    color: "sw-9",
    isPublished: true,
  },
  {
    name: "JavaScript",
    slug: "javascript",
    track: "webdev",
    description: "Scope, closures, this, prototypes, the event loop, and code to read.",
    icon: "keyboard",
    color: "sw-4",
    isPublished: true,
  },
  {
    name: "Network",
    slug: "network",
    track: "webdev",
    description: "HTTP methods and headers, caching, CORS, CDNs and real-time transports.",
    icon: "database",
    color: "sw-7",
    isPublished: true,
  },
  {
    name: "Performance",
    slug: "performance",
    track: "webdev",
    description: "Loading, rendering, scrolling and animation performance.",
    icon: "zap",
    color: "sw-5",
    isPublished: true,
  },
  {
    name: "Testing",
    slug: "testing",
    track: "webdev",
    description: "Unit and integration tests, tools, linting and good practice.",
    icon: "bug",
    color: "sw-2",
    isPublished: true,
  },
  {
    name: "Web fundamentals",
    slug: "web",
    track: "webdev",
    description: "Rendering, SEO, security, accessibility and progressive enhancement.",
    icon: "book",
    color: "sw-1",
    isPublished: true,
  },
];

/** Question files, each naming its category by slug. */
export const SEED_FILES: { name: string; data: unknown }[] = [
  { name: "react-legacy", data: reactLegacy },
  { name: "h5bp/html", data: h5bpHtml },
  { name: "h5bp/css", data: h5bpCss },
  { name: "h5bp/javascript", data: h5bpJavascript },
  { name: "h5bp/network", data: h5bpNetwork },
  { name: "h5bp/performance", data: h5bpPerformance },
  { name: "h5bp/testing", data: h5bpTesting },
  { name: "h5bp/web", data: h5bpWeb },
];
