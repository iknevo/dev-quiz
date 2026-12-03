import { describe, expect, it } from "vitest";

import { grade, missedOptionIds, optionOutcome } from "./grading";
import { shuffle } from "./shuffle";

describe("grade", () => {
  it.each([
    ["single", ["o2"], ["o2"], true],
    ["single", ["o2"], ["o1"], false],
    ["single", ["o2"], [], false],
    ["single", ["o2"], ["o2", "o1"], false],
    ["true_false", ["o1"], ["o1"], true],
    ["true_false", ["o1"], ["o2"], false],
    ["multiple", ["o1", "o3"], ["o3", "o1"], true],
    ["multiple", ["o1", "o3"], ["o1"], false],
    ["multiple", ["o1", "o3"], ["o1", "o2", "o3"], false],
    ["multiple", ["o1", "o3"], ["o1", "o1", "o3"], true],
    ["multiple", ["o1"], [], false],
  ] as const)("%s correct=%o picked=%o → %s", (type, correct, picked, expected) => {
    expect(grade(type, [...correct], [...picked])).toBe(expected);
  });
});

describe("review helpers", () => {
  it("lists missed options", () => {
    expect(missedOptionIds(["o1", "o3"], ["o1", "o2"])).toEqual(["o3"]);
  });

  it("labels every option", () => {
    const outcome = (id: string) => optionOutcome(id, ["o1", "o3"], ["o1", "o2"]);

    expect(["o1", "o2", "o3", "o4"].map(outcome)).toEqual([
      "correct",
      "wrong",
      "missed",
      "neutral",
    ]);
  });
});

describe("shuffle", () => {
  it("returns a permutation and leaves the input alone", () => {
    const input = ["a", "b", "c", "d", "e"];
    const out = shuffle(input);

    expect([...out].sort()).toEqual(input);
    expect(input).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("is deterministic with a seeded random", () => {
    const seeded = () => {
      let s = 42;

      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    };

    expect(shuffle([1, 2, 3, 4, 5], seeded())).toEqual(shuffle([1, 2, 3, 4, 5], seeded()));
  });
});
