/** The Web development track: the h5bp-based categories (see ../h5bp/README.md) and their top-ups. */
import h5bpCss from "../h5bp/css.json";
import h5bpHtml from "../h5bp/html.json";
import h5bpJavascript from "../h5bp/javascript.json";
import h5bpNetwork from "../h5bp/network.json";
import h5bpPerformance from "../h5bp/performance.json";
import h5bpTesting from "../h5bp/testing.json";
import h5bpWeb from "../h5bp/web.json";
import { definePack } from "../pack";

import { DEFAULT_TRACK } from "@/features/core/utils/migrate-tracks";

export const webdev = definePack({
  track: DEFAULT_TRACK,
  categories: [
    {
      name: "HTML",
      slug: "html",
      description: "Documents, semantics, scripts, images, storage and i18n.",
      icon: "code",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "CSS",
      slug: "css",
      description: "Specificity, the box model, layout, positioning and responsive design.",
      icon: "layout",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "JavaScript",
      slug: "javascript",
      description: "Scope, closures, this, prototypes, the event loop, and code to read.",
      icon: "keyboard",
      color: "sw-4",
      isPublished: true,
    },
    {
      name: "Network",
      slug: "network",
      description: "HTTP methods and headers, caching, CORS, CDNs and real-time transports.",
      icon: "database",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "Performance",
      slug: "performance",
      description: "Loading, rendering, scrolling and animation performance.",
      icon: "zap",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "Testing",
      slug: "testing",
      description: "Unit and integration tests, tools, linting and good practice.",
      icon: "bug",
      color: "sw-2",
      isPublished: true,
    },
    {
      name: "Web fundamentals",
      slug: "web",
      description: "Rendering, SEO, security, accessibility and progressive enhancement.",
      icon: "book",
      color: "sw-1",
      isPublished: true,
    },
  ],
  files: [
    { name: "h5bp/html", data: h5bpHtml, legacy: true },
    { name: "h5bp/css", data: h5bpCss, legacy: true },
    { name: "h5bp/javascript", data: h5bpJavascript, legacy: true },
    { name: "h5bp/network", data: h5bpNetwork, legacy: true },
    { name: "h5bp/performance", data: h5bpPerformance, legacy: true },
    { name: "h5bp/testing", data: h5bpTesting, legacy: true },
    { name: "h5bp/web", data: h5bpWeb, legacy: true },
  ],
  // Filled in with the Phase 5 top-ups (see README.md).
  tags: {},
  referenceHosts: ["developer.mozilla.org", "web.dev"],
});
