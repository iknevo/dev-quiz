/** A complete v1 import file with one question: the "Example file" download and the format guide. */
export const IMPORT_EXAMPLE = {
  version: 1,
  category: "react",
  questions: [
    {
      type: "single",
      prompt: "What does this component render first?",
      code: {
        lang: "tsx",
        source: "function App() {\n  const [n] = useState(() => 1 + 1);\n  return <p>{n}</p>;\n}",
      },
      options: ["1", "2", "undefined", "Nothing, it throws"],
      correct: [1],
      explanation: "A function passed to `useState` runs once, on the first render.",
      difficulty: "easy",
      tags: ["hooks", "state"],
      references: [
        { title: "useState – React docs", url: "https://react.dev/reference/react/useState" },
      ],
    },
  ],
};
