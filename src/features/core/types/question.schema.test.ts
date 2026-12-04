import { describe, expect, it } from "vitest";

import { slugify } from "./category.schema";
import {
  importFileSchema,
  importRowSchema,
  questionToRow,
  rowToQuestionFields,
} from "./import.schema";
import { answerProblems, questionInputSchema } from "./question.schema";

const base = {
  categoryId: "65a000000000000000000001",
  type: "single" as const,
  prompt: "What does JSX compile to?",
  options: [
    { id: "o1", text: "HTML strings" },
    { id: "o2", text: "Function calls" },
  ],
  correctOptionIds: ["o2"],
  explanation: "JSX becomes jsx() / createElement calls.",
  difficulty: "easy" as const,
};

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((i) => i.message) ?? [];

describe("answerProblems", () => {
  it.each([
    [{ type: "single", optionCount: 4, correctCount: 1 }, []],
    [{ type: "single", optionCount: 4, correctCount: 2 }, ["Mark exactly one correct option"]],
    [{ type: "multiple", optionCount: 4, correctCount: 3 }, []],
    [{ type: "multiple", optionCount: 4, correctCount: 0 }, ["Mark at least one correct option"]],
    [{ type: "true_false", optionCount: 2, correctCount: 1 }, []],
    [
      { type: "true_false", optionCount: 3, correctCount: 1 },
      ["A true/false question has exactly 2 options"],
    ],
    [{ type: "single", optionCount: 1, correctCount: 1 }, ["Use 2 to 6 options"]],
    [{ type: "single", optionCount: 7, correctCount: 1 }, ["Use 2 to 6 options"]],
  ] as const)("%o", (shape, expected) => {
    expect(answerProblems(shape)).toEqual(expected);
  });
});

describe("questionInputSchema", () => {
  it("accepts a valid question and defaults tags and status", () => {
    const result = questionInputSchema.parse(base);

    expect(result.tags).toEqual([]);
    expect(result.status).toBe("draft");
  });

  it("rejects a correct id that points nowhere", () => {
    const result = questionInputSchema.safeParse({ ...base, correctOptionIds: ["o9"] });

    expect(messages(result)).toContain("A correct answer points at a missing option");
  });

  it("rejects duplicate option text, case-insensitively", () => {
    const result = questionInputSchema.safeParse({
      ...base,
      options: [
        { id: "o1", text: "Yes" },
        { id: "o2", text: "yes" },
      ],
    });

    expect(messages(result)).toContain("Two options have the same text");
  });

  it("normalizes and dedupes tags", () => {
    const result = questionInputSchema.parse({ ...base, tags: ["Hooks", "hooks", " jsx "] });

    expect(result.tags).toEqual(["hooks", "jsx"]);
  });
});

describe("import rows", () => {
  const row = {
    type: "multiple",
    prompt: "Which are hooks?",
    options: ["useState", "useEffect", "render"],
    correct: [1, 0],
    explanation: "Hooks start with use.",
    difficulty: "medium",
  };

  it("maps indexes to stable option ids", () => {
    const fields = rowToQuestionFields(importRowSchema.parse(row));

    expect(fields.options.map((o) => o.id)).toEqual(["o1", "o2", "o3"]);
    expect(fields.correctOptionIds).toEqual(["o1", "o2"]);
    expect(fields.code).toBeNull();
  });

  it("round-trips through export", () => {
    const fields = rowToQuestionFields(importRowSchema.parse(row));

    expect(questionToRow(fields)).toMatchObject({ options: row.options, correct: [0, 1] });
  });

  it("flags an index past the last option", () => {
    const result = importRowSchema.safeParse({ ...row, correct: [3] });

    expect(messages(result)).toContain("Index 3 is past the last option");
  });

  it("keeps bad rows out of the envelope check", () => {
    const result = importFileSchema.safeParse({ version: 1, questions: [{ nope: true }] });

    expect(result.success).toBe(true);
  });

  it("rejects other versions and empty files", () => {
    expect(importFileSchema.safeParse({ version: 2, questions: [{}] }).success).toBe(false);
    expect(importFileSchema.safeParse({ version: 1, questions: [] }).success).toBe(false);
  });
});

describe("slugify", () => {
  it.each([
    ["React Hooks!", "react-hooks"],
    ["Next.js", "nextjs"],
    ["  Crème brûlée  ", "creme-brulee"],
  ])("%s → %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});

describe("reporting every problem at once", () => {
  it("flags the answer rules even when the prompt is also invalid", () => {
    const result = questionInputSchema.safeParse({ ...base, prompt: "", correctOptionIds: [] });

    expect(messages(result)).toEqual(
      expect.arrayContaining(["At least 5 characters", "Mark exactly one correct option"])
    );
  });

  it("does the same for import rows", () => {
    const result = importRowSchema.safeParse({
      type: "single",
      prompt: "",
      options: ["a", "b"],
      correct: [0, 1],
      explanation: "long enough explanation",
      difficulty: "easy",
    });

    expect(messages(result)).toEqual(
      expect.arrayContaining(["At least 5 characters", "Mark exactly one correct option"])
    );
  });
});

it("doesn't call blank options duplicates", () => {
  const result = questionInputSchema.safeParse({
    ...base,
    options: [
      { id: "o1", text: "" },
      { id: "o2", text: "" },
    ],
  });

  expect(messages(result)).not.toContain("Two options have the same text");
});

describe("references", () => {
  it("defaults to none and accepts http(s) links", () => {
    expect(questionInputSchema.parse(base).references).toEqual([]);
    expect(
      questionInputSchema.safeParse({
        ...base,
        references: [{ title: "JSX", url: "https://react.dev/learn/writing-markup-with-jsx" }],
      }).success
    ).toBe(true);
  });

  it("refuses other protocols, blank titles and more than 5 links", () => {
    const link = { title: "Docs", url: "https://react.dev" };

    expect(
      questionInputSchema.safeParse({
        ...base,
        references: [{ title: "x", url: "javascript:alert(1)" }],
      }).success
    ).toBe(false);
    expect(
      questionInputSchema.safeParse({ ...base, references: [{ ...link, title: " " }] }).success
    ).toBe(false);
    expect(
      questionInputSchema.safeParse({ ...base, references: Array(6).fill(link) }).success
    ).toBe(false);
  });
});
