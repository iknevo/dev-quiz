/** The Rust track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import rustBasics from "./rust-basics.json";
import rustCargo from "./rust-cargo.json";
import rustConcurrency from "./rust-concurrency.json";
import rustOwnership from "./rust-ownership.json";
import rustTraits from "./rust-traits.json";

export const rust = definePack({
  track: {
    name: "Rust Development",
    slug: "rust-development",
    description: "Ownership, types, traits, error handling, concurrency, async and Cargo.",
    icon: "code",
    color: "sw-3",
    isPublished: true,
  },
  categories: [
    {
      name: "Rust basics",
      slug: "rust-basics",
      description:
        "Variables, types, control flow, structs, enums, pattern matching, collections and errors.",
      icon: "code",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "Ownership & lifetimes",
      slug: "rust-ownership",
      description: "Moves, borrowing, slices, lifetimes, smart pointers and interior mutability.",
      icon: "shield",
      color: "sw-2",
      isPublished: true,
    },
    {
      name: "Traits & generics",
      slug: "rust-traits",
      description: "Traits, generics, trait objects, closures, iterators and the standard traits.",
      icon: "box",
      color: "sw-4",
      isPublished: true,
    },
    {
      name: "Concurrency & async",
      slug: "rust-concurrency",
      description: "Threads, Send and Sync, channels, shared state, async/await and Tokio.",
      icon: "zap",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "Cargo, modules & testing",
      slug: "rust-cargo",
      description: "Crates, modules and visibility, dependencies, features, workspaces and tests.",
      icon: "git",
      color: "sw-10",
      isPublished: true,
    },
  ],
  files: [
    { name: "rust/rust-basics", data: rustBasics },
    { name: "rust/rust-ownership", data: rustOwnership },
    { name: "rust/rust-traits", data: rustTraits },
    { name: "rust/rust-concurrency", data: rustConcurrency },
    { name: "rust/rust-cargo", data: rustCargo },
  ],
  tags: {
    "rust-basics": [
      "variables",
      "types",
      "functions",
      "control-flow",
      "structs",
      "enums",
      "patterns",
      "collections",
      "strings",
      "errors",
    ],
    "rust-ownership": [
      "ownership",
      "move-copy",
      "borrowing",
      "slices",
      "lifetimes",
      "smart-pointers",
      "interior-mutability",
      "drop",
    ],
    "rust-traits": [
      "traits",
      "generics",
      "trait-objects",
      "associated-types",
      "std-traits",
      "operators",
      "closures",
      "iterators",
    ],
    "rust-concurrency": [
      "threads",
      "send-sync",
      "channels",
      "shared-state",
      "atomics",
      "async",
      "futures",
      "tokio",
    ],
    "rust-cargo": [
      "packages",
      "modules",
      "visibility",
      "dependencies",
      "features",
      "workspaces",
      "testing",
      "docs",
      "tooling",
    ],
  },
  referenceHosts: ["doc.rust-lang.org", "rust-lang.github.io", "tokio.rs", "docs.rs"],
});
