/** The Flutter track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import dart from "./dart.json";
import flutterAsync from "./flutter-async.json";
import flutterPlatform from "./flutter-platform.json";
import flutterState from "./flutter-state.json";
import flutterWidgets from "./flutter-widgets.json";

export const flutter = definePack({
  track: {
    name: "Flutter",
    slug: "flutter",
    description: "Dart, widgets, state, navigation, async, testing and the platform.",
    icon: "phone",
    color: "sw-9",
    isPublished: true,
  },
  categories: [
    {
      name: "Dart",
      slug: "dart",
      description: "Types, null safety, classes, records, patterns, collections and async.",
      icon: "code",
      color: "sw-10",
      isPublished: true,
    },
    {
      name: "Widgets & layout",
      slug: "flutter-widgets",
      description: "Widgets, the element tree, constraints, layout, theming and input.",
      icon: "layout",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "State management",
      slug: "flutter-state",
      description: "setState, InheritedWidget, Provider, Riverpod, Bloc and choosing between them.",
      icon: "grid",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Navigation & async",
      slug: "flutter-async",
      description:
        "Navigator, go_router, deep links, Futures and Streams in the UI, isolates and networking.",
      icon: "zap",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "Testing, performance & platform",
      slug: "flutter-platform",
      description:
        "Unit, widget and integration tests, performance, build modes and native integration.",
      icon: "bug",
      color: "sw-2",
      isPublished: true,
    },
  ],
  files: [
    { name: "flutter/dart", data: dart },
    { name: "flutter/flutter-widgets", data: flutterWidgets },
    { name: "flutter/flutter-state", data: flutterState },
    { name: "flutter/flutter-async", data: flutterAsync },
    { name: "flutter/flutter-platform", data: flutterPlatform },
  ],
  tags: {
    dart: [
      "null-safety",
      "types",
      "functions",
      "classes",
      "inheritance",
      "records-patterns",
      "collections",
      "async",
      "errors",
    ],
    "flutter-widgets": [
      "widgets",
      "lifecycle",
      "trees",
      "constraints",
      "layout",
      "scrolling",
      "theming",
      "input",
      "responsive",
    ],
    "flutter-state": [
      "setstate",
      "inherited-widget",
      "notifiers",
      "provider",
      "riverpod",
      "bloc",
      "architecture",
      "rebuilds",
    ],
    "flutter-async": [
      "navigator",
      "router",
      "deep-links",
      "future-builder",
      "networking",
      "isolates",
      "persistence",
      "context-async",
    ],
    "flutter-platform": [
      "unit-tests",
      "widget-tests",
      "integration-tests",
      "rendering",
      "performance",
      "build-modes",
      "platform-channels",
      "packages",
      "release",
    ],
  },
  referenceHosts: [
    "dart.dev",
    "docs.flutter.dev",
    "api.flutter.dev",
    "api.dart.dev",
    "riverpod.dev",
    "bloclibrary.dev",
    "pub.dev",
  ],
});
