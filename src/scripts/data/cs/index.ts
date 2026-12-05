/** The CS fundamentals track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import algorithms from "./algorithms.json";
import dataStructures from "./data-structures.json";
import oopPatterns from "./oop-patterns.json";

export const cs = definePack({
  track: {
    name: "CS fundamentals",
    slug: "cs",
    description: "Data structures, algorithms and Big-O, OOP and design patterns.",
    icon: "lightbulb",
    color: "sw-4",
    isPublished: true,
  },
  categories: [
    {
      name: "Data structures",
      slug: "data-structures",
      description:
        "Arrays, linked lists, stacks and queues, hash tables, trees, heaps, graphs and tries.",
      icon: "grid",
      color: "sw-4",
      isPublished: true,
    },
    {
      name: "Algorithms & Big-O",
      slug: "algorithms",
      description:
        "Complexity analysis, searching, sorting, recursion, graph traversal, dynamic programming and greedy.",
      icon: "lightbulb",
      color: "sw-3",
      isPublished: true,
    },
    {
      name: "OOP & design patterns",
      slug: "oop-patterns",
      description:
        "Encapsulation, inheritance and composition, polymorphism, SOLID and the classic design patterns.",
      icon: "box",
      color: "sw-1",
      isPublished: true,
    },
  ],
  files: [
    { name: "cs/data-structures", data: dataStructures },
    { name: "cs/algorithms", data: algorithms },
    { name: "cs/oop-patterns", data: oopPatterns },
  ],
  tags: {
    "data-structures": [
      "arrays",
      "linked-lists",
      "stacks-queues",
      "hash-tables",
      "trees",
      "heaps",
      "graphs",
      "tries-sets",
    ],
    algorithms: [
      "big-o",
      "searching",
      "sorting",
      "recursion",
      "graph-traversal",
      "dynamic-programming",
      "techniques",
    ],
    "oop-patterns": [
      "pillars",
      "composition",
      "solid",
      "creational",
      "structural",
      "behavioral",
      "principles",
    ],
  },
  referenceHosts: [
    "en.wikipedia.org",
    "docs.python.org",
    "developer.mozilla.org",
    "wiki.python.org",
    "typescriptlang.org",
    "martinfowler.com",
  ],
});
