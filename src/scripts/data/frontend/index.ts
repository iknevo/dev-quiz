/** The Frontend frameworks track. React and Next.js moved here from Web development (`migrateCatalog`). */
import { definePack } from "../pack";
import reactLegacy from "../react-legacy.json";

export const frontend = definePack({
  track: {
    name: "Frontend frameworks",
    slug: "frontend",
    description: "React, Next.js, TypeScript, Vue, Angular, state management and Tailwind.",
    icon: "code",
    color: "sw-11",
    isPublished: true,
  },
  categories: [
    {
      name: "React",
      slug: "react",
      description: "Components, props, state, hooks and effects.",
      icon: "code",
      color: "sw-10",
      isPublished: true,
    },
    {
      name: "Next.js",
      slug: "nextjs",
      description: "Routing, Server Components, caching and data fetching.",
      icon: "zap",
      color: "sw-11",
      isPublished: false,
    },
  ],
  files: [{ name: "react-legacy", data: reactLegacy, legacy: true }],
  // Filled in with Phase 2 (see README.md).
  tags: {},
  referenceHosts: ["react.dev", "nextjs.org", "developer.mozilla.org"],
});
