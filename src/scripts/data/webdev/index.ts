/**
 * The Web development track: the h5bp-based categories (see ../h5bp/README.md),
 * their top-ups, and Accessibility and Web security. Sources and syllabus: README.md.
 */
import h5bpCss from "../h5bp/css.json";
import h5bpHtml from "../h5bp/html.json";
import h5bpJavascript from "../h5bp/javascript.json";
import h5bpNetwork from "../h5bp/network.json";
import h5bpPerformance from "../h5bp/performance.json";
import h5bpTesting from "../h5bp/testing.json";
import h5bpWeb from "../h5bp/web.json";
import { definePack } from "../pack";

import accessibility from "./accessibility.json";
import css from "./css.json";
import html from "./html.json";
import network from "./network.json";
import performance from "./performance.json";
import testing from "./testing.json";
import webSecurity from "./web-security.json";
import web from "./web.json";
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
    {
      name: "Accessibility",
      slug: "accessibility",
      description:
        "WCAG, semantics, keyboard access, ARIA, forms, color and testing for accessibility.",
      icon: "target",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Web security",
      slug: "web-security",
      description:
        "XSS, CSRF, CSP, cookies, the same-origin policy, CORS and supply-chain risks in the browser.",
      icon: "shield",
      color: "sw-2",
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
    { name: "webdev/html", data: html },
    { name: "webdev/css", data: css },
    { name: "webdev/network", data: network },
    { name: "webdev/performance", data: performance },
    { name: "webdev/testing", data: testing },
    { name: "webdev/web", data: web },
    { name: "webdev/accessibility", data: accessibility },
    { name: "webdev/web-security", data: webSecurity },
  ],
  // For the top-ups and new categories; the legacy h5bp files keep their own tags.
  tags: {
    html: ["semantics", "forms", "media", "metadata", "dom"],
    css: ["modern"],
    network: ["http", "caching", "cors", "transports", "tls"],
    performance: ["web-vitals", "loading", "images-fonts", "rendering", "runtime"],
    testing: ["unit", "components", "e2e", "strategy", "tools"],
    web: ["browser", "rendering", "apis", "standards"],
    accessibility: ["wcag", "semantics", "keyboard", "aria", "forms", "visual", "testing"],
    "web-security": [
      "xss",
      "csp",
      "csrf",
      "cookies",
      "origin",
      "transport",
      "supply-chain",
      "auth-ui",
    ],
  },
  referenceHosts: [
    "developer.mozilla.org",
    "web.dev",
    "w3.org",
    "cheatsheetseries.owasp.org",
    "owasp.org",
    "html.spec.whatwg.org",
    "playwright.dev",
    "vitest.dev",
    "testing-library.com",
  ],
});
