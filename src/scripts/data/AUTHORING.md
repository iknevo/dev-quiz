# Writing seed questions

Every question file under `src/scripts/data/<track>/` follows this standard. `seed-data.test.ts` enforces whatever can be checked mechanically, `bun run seed:links` checks the links, and a second person (or agent) fact-checks the rest.

DevQuiz is for **learning**. A good question teaches one idea, and its explanation is worth reading even when you got it right.

## The file

A v1 import file (the same format as the admin's JSON import), named after its category: `flutter/dart.json` holds `"category": "dart"`.

```json
{ "version": 1, "category": "dart", "questions": [ … ] }
```

Each question has `type`, `prompt`, optional `code` (`{ "lang", "source" }`), `options` (plain strings), `correct` (zero-based indexes), `explanation`, `difficulty`, `tags` and `references`. List the file in its pack's `index.ts`, and the category's tags under `tags`.

## The mix (per category, about 40 questions)

- **Coverage:** follow the category's syllabus in the track README, and hit each subtopic's target count to within ±2.
- **Difficulty:** about 35% easy, 40% medium, 25% hard.
  - **Easy:** a core fact or term that someone who has used the tool for a month should know.
  - **Medium:** applying it: predicting behavior, choosing the right API, spotting the bug.
  - **Hard:** edge cases, interactions between two features, or performance and correctness trade-offs. Never obscure trivia.
- **Types:** about 75% `single`, 15% `multiple`, 10% `true_false`.
  - A `multiple` question says "Select all that apply.", has 4 or 5 options and 2 or 3 correct ones.
  - A `true_false` question starts with "True or false:" and has the options `["True", "False"]`. Make about half of them false.
- **Code:** in language and framework categories, at least 30% of questions show code. Snippets are short (under 20 lines), complete enough to reason about, and formatted the way the language's own formatter would. `lang` is one of the languages in `src/lib/code-langs.ts`.
- **Answer positions:** spread the correct option across positions. The test fails if one position holds more than 40% of a category's single-answer keys.

## Prompts

- One concept per question. If you need "and" to say what it tests, split it.
- Self-contained: never "the code above" or "the previous question".
- **Pin the version** wherever behavior changed between versions ("In Dart 3…", "In Next.js 16…", "In PostgreSQL 17…"). Use the versions pinned in the track README. Don't write questions whose answer will change with the next minor release.
- No trivia about release dates, authors, company history or version numbers for their own sake.
- No trick questions. The difficulty should come from understanding, not from reading carefully for a typo.
- Markdown works in prompts and explanations (inline `code`, **bold**). Keep prompts under about 300 characters, plus the code.

## Options

- **Four options** for `single`. Every distractor is something a real learner believes: a common misconception, a neighboring API, or behavior from another language or an older version. Distractors that are obviously wrong teach nothing.
- All options have similar length and grammar. The correct one must not stand out by being the longest or the most hedged.
- No "all of the above", "none of the above" or "both A and B".
- **Plain text only** (they aren't rendered as markdown), and no backticks. Write API names bare: `setState`, `useEffect`, `SELECT DISTINCT`.
- At most 300 characters each, and no two options with the same text.
- Exactly the marked options are correct, under any reasonable reading. If an expert could argue for a second answer, rewrite.

## Explanations

- Say **why the answer is right**, then **why the most tempting distractor is wrong**. Two to five sentences is the usual length; at least 40 characters (the test enforces it).
- Teach the underlying rule, not only the fact. Bold the key term once.
- If the answer depends on a version or configuration, say so.

## Tags

- 1 to 4 tags per question, **only from the category's vocabulary** in the pack's `index.ts` (the test enforces it). Weak topics on `/profile` group a player's answers by track and tag, so a stable, small vocabulary (8 to 16 tags) makes them meaningful.
- The first tag is the main subtopic.

## References

- 1 to 3 links per question, **official docs only**, from the pack's `referenceHosts` (the test enforces it). Link the most specific page that confirms the answer, not a docs home page.
- Every link must resolve (`bun run seed:links <track>`). Never guess a URL. Open it first.
- Titles are the page's own title, shortened to at most 100 characters.

## Sources and originality

- **Official docs are the source of truth.** If a source question disagrees with the docs, the docs win.
- The licensed question banks listed in each track README (MIT, CC BY) may be adapted: turned into multiple choice, corrected and reworded. Credit them in the README.
- Everything else (docs under NC or SA licenses, repos without a license, blog posts, roadmap.sh) supplies facts and topic ideas only. Write all wording yourself.
- No near-duplicates within a category or with existing seed files. Two questions that test the same fact with different wording count as one.
- Prompts must be unique across all files (the test hashes prompt plus code).

## The quality bar

Two existing questions to match.

A `single` question with code. The distractors are real misconceptions about delegation, and the explanation teaches bubbling:

```json
{
  "type": "single",
  "prompt": "This single listener on the list handles clicks on every `<li>`, even items added later. What is this technique, event delegation, relying on?",
  "code": {
    "lang": "js",
    "source": "const list = document.querySelector(\"#todo\");\n\nlist.addEventListener(\"click\", (event) => {\n  const item = event.target.closest(\"li\");\n  if (item) item.classList.toggle(\"done\");\n});"
  },
  "options": [
    "addEventListener on a parent copies the listener onto each of its current and future children",
    "The browser re-runs addEventListener for the parent whenever a new child is appended",
    "Click events bubble up from the clicked li to the list, where the handler inspects event.target",
    "The list's listener runs in the capture phase only, before the li itself receives the event"
  ],
  "correct": [2],
  "explanation": "**Event delegation** puts one listener on a common ancestor. Because a click **bubbles** from the element that was clicked up through its ancestors, the list's handler runs for every item and uses `event.target` (here with `closest()`) to find which one. Nothing is copied to the children, which is why items added later work with no extra code.",
  "difficulty": "medium",
  "tags": ["events", "event-delegation"],
  "references": [
    {
      "title": "Event bubbling",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling"
    }
  ]
}
```

A `multiple` question. The one wrong option is a believable mix-up (request header vs. response header), and the explanation corrects it:

```json
{
  "type": "multiple",
  "prompt": "A browser receives this response from a CDN. Which statements about these headers are true? Select all that apply.",
  "code": {
    "lang": "bash",
    "source": "HTTP/1.1 200 OK\nDate: Fri, 04 Dec 2026 10:00:00 GMT\nExpires: Fri, 04 Dec 2026 11:00:00 GMT\nLast-Modified: Tue, 01 Dec 2026 08:00:00 GMT\nAge: 120\nContent-Type: text/css"
  },
  "options": [
    "Expires is the absolute time after which the cached response is considered stale",
    "Date is when the origin server generated this response",
    "Age: 120 means the response has spent about 120 seconds in a cache",
    "If-Modified-Since is missing, so the browser can never revalidate this file"
  ],
  "correct": [0, 1, 2],
  "explanation": "`Date` is when the message was created, `Expires` gives an absolute staleness time (a `Cache-Control: max-age` overrides it), and `Age` is how long a shared cache such as a CDN has held the response. **`If-Modified-Since` is a request header**: when the copy goes stale, the browser sends it back with the `Last-Modified` value, and the server answers `304 Not Modified` if nothing changed.",
  "difficulty": "hard",
  "tags": ["http", "caching", "headers"],
  "references": [
    {
      "title": "Expires",
      "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Expires"
    }
  ]
}
```

## Process

1. **Author.** Write the file from the syllabus. Run `bun run seed:check <track>/<category>.json --links` until it reports no errors. It checks one file against this standard, even before the pack is registered in `seed-data.ts`, and prints the mix and syllabus coverage. Once the pack is registered, `bun run test src/scripts/data` and `bun run seed:links <track>` cover it too.
2. **Verify** (a different person or agent, who gets only the file and this standard). For every question:
   - Open the references and confirm the fact for the pinned version.
   - Confirm that exactly the marked options are correct and that the prompt is unambiguous.
   - Check the distractors and the explanation against the rules above, and look for near-duplicates.

   Fix or delete what fails, and keep a short change log.

3. **Review.** A maintainer reads a sample of each category, and every hard question, before the files are committed.
