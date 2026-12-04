/** The React Native track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import rnCore from "./rn-core.json";
import rnNative from "./rn-native.json";
import rnNavigation from "./rn-navigation.json";
import rnPerformance from "./rn-performance.json";
import rnTesting from "./rn-testing.json";

export const reactNative = definePack({
  track: {
    name: "React Native",
    slug: "react-native",
    description: "Core components, navigation, native modules and Expo, performance and testing.",
    icon: "phone",
    color: "sw-10",
    isPublished: true,
  },
  categories: [
    {
      name: "React Native core",
      slug: "rn-core",
      description: "Core components, styling, Flexbox, platform differences and the JS runtime.",
      icon: "phone",
      color: "sw-10",
      isPublished: true,
    },
    {
      name: "Navigation",
      slug: "rn-navigation",
      description: "React Navigation stacks, tabs and drawers, params, Expo Router and deep links.",
      icon: "grid",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "Native & Expo",
      slug: "rn-native",
      description:
        "The New Architecture, native modules, Expo, EAS builds and updates, and permissions.",
      icon: "cpu",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "Lists & performance",
      slug: "rn-performance",
      description: "FlatList and virtualization, re-renders, animations, images and app startup.",
      icon: "zap",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "Testing & debugging",
      slug: "rn-testing",
      description: "Unit and component tests, end-to-end tests, debugging tools and common errors.",
      icon: "bug",
      color: "sw-2",
      isPublished: true,
    },
  ],
  files: [
    { name: "react-native/rn-core", data: rnCore },
    { name: "react-native/rn-navigation", data: rnNavigation },
    { name: "react-native/rn-native", data: rnNative },
    { name: "react-native/rn-performance", data: rnPerformance },
    { name: "react-native/rn-testing", data: rnTesting },
  ],
  tags: {
    "rn-core": [
      "components",
      "styling",
      "flexbox",
      "platform",
      "input",
      "architecture",
      "assets",
      "accessibility",
    ],
    "rn-navigation": [
      "stack",
      "params",
      "tabs-drawer",
      "lifecycle",
      "expo-router",
      "deep-links",
      "auth-flow",
    ],
    "rn-native": [
      "new-architecture",
      "native-modules",
      "expo",
      "eas",
      "updates",
      "permissions",
      "storage",
      "env",
    ],
    "rn-performance": [
      "flatlist",
      "virtualization",
      "rerenders",
      "animations",
      "threads",
      "images",
      "startup",
      "profiling",
    ],
    "rn-testing": ["jest", "testing-library", "e2e", "debugging", "errors", "metro", "release"],
  },
  referenceHosts: [
    "reactnative.dev",
    "docs.expo.dev",
    "reactnavigation.org",
    "docs.swmansion.com",
    "callstack.github.io",
    "oss.callstack.com",
    "jestjs.io",
    "wix.github.io",
    "docs.maestro.dev",
    "metrobundler.dev",
    "shopify.github.io",
    "react.dev",
    "developer.mozilla.org",
  ],
});
