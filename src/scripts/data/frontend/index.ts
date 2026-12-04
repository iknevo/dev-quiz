/** The Frontend frameworks track. React and Next.js moved here from Web development (`migrateCatalog`). */
import { definePack } from "../pack";
import reactLegacy from "../react-legacy.json";

import angular from "./angular.json";
import nextjs from "./nextjs.json";
import react from "./react.json";
import stateManagement from "./state-management.json";
import tailwind from "./tailwind.json";
import typescript from "./typescript.json";
import vue from "./vue.json";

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
      isPublished: true,
    },
    {
      name: "TypeScript",
      slug: "typescript",
      description: "Types, narrowing, generics, utility types and the type system's sharp edges.",
      icon: "keyboard",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "Vue",
      slug: "vue",
      description: "Reactivity, components, the Composition API, templates and the Vue ecosystem.",
      icon: "layout",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Angular",
      slug: "angular",
      description: "Components, signals, templates, dependency injection, routing and forms.",
      icon: "shield",
      color: "sw-2",
      isPublished: true,
    },
    {
      name: "State management",
      slug: "state-management",
      description: "Local vs. global vs. server state, Redux Toolkit, Zustand and TanStack Query.",
      icon: "grid",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "Tailwind CSS",
      slug: "tailwind",
      description:
        "Utility classes, responsive and state variants, v4 configuration and customization.",
      icon: "layout",
      color: "sw-11",
      isPublished: true,
    },
  ],
  files: [
    { name: "react-legacy", data: reactLegacy, legacy: true },
    { name: "frontend/react", data: react },
    { name: "frontend/nextjs", data: nextjs },
    { name: "frontend/typescript", data: typescript },
    { name: "frontend/vue", data: vue },
    { name: "frontend/angular", data: angular },
    { name: "frontend/state-management", data: stateManagement },
    { name: "frontend/tailwind", data: tailwind },
  ],
  tags: {
    react: ["rendering", "state", "effects", "refs", "memo", "context", "actions", "suspense"],
    nextjs: [
      "routing",
      "server-components",
      "data-fetching",
      "caching",
      "server-actions",
      "proxy",
      "rendering",
      "optimizations",
    ],
    typescript: [
      "basics",
      "objects",
      "unions",
      "narrowing",
      "generics",
      "utility-types",
      "advanced",
      "structural",
      "config",
    ],
    vue: [
      "reactivity",
      "watchers",
      "templates",
      "components",
      "composition",
      "rendering",
      "router",
      "state",
    ],
    angular: [
      "components",
      "signals",
      "templates",
      "di",
      "change-detection",
      "routing",
      "forms",
      "rxjs",
    ],
    "state-management": ["concepts", "redux", "rtk-query", "zustand", "tanstack-query", "patterns"],
    tailwind: [
      "utilities",
      "variants",
      "responsive",
      "dark-mode",
      "config",
      "layout",
      "practices",
      "performance",
    ],
  },
  referenceHosts: [
    "react.dev",
    "nextjs.org",
    "typescriptlang.org",
    "vuejs.org",
    "angular.dev",
    "rxjs.dev",
    "redux.js.org",
    "redux-toolkit.js.org",
    "tanstack.com",
    "zustand.docs.pmnd.rs",
    "tailwindcss.com",
    "developer.mozilla.org",
  ],
});
