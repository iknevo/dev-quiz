# DevQuiz

A pixel-art quiz app for developers who want to **learn**, not just score. Every answer comes with an explanation and links to read more. Your mistakes come back for review, and your accuracy is tracked per category and per topic.

It ships with about 190 questions on React, HTML, CSS, JavaScript, networking, performance, testing and web fundamentals. Guests can play right away; signing in saves progress. Admins manage questions, categories and users from a built-in dashboard.

![The category screen](docs/screenshots/play.png)

| A question after answering                              | Profile and progress                              |
| ------------------------------------------------------- | ------------------------------------------------- |
| ![A JavaScript question](docs/screenshots/question.png) | ![The profile page](docs/screenshots/profile.png) |

## Features

**For players**

- **Questions:** multiple choice with one or several right answers, plus true/false. Many come with highlighted code.
- **After every answer:** an explanation and "learn more" links (MDN, web.dev, react.dev).
- **Ways to play:** by category, by topic (tag), by difficulty, or a mixed quiz across a track (Web development, Data, …).
- **Timed mode:** 30 seconds a question, enforced by the server.
- Guests can play without an account. Their results move into the account if they sign up.

**For signed-in learners**

- **Review mistakes:** wrong answers come back until you get them right.
- **Profile:** accuracy per category, **weak topics** with a practice button for each, and quiz history.
- **Saved questions:** bookmark any question and practice your saved set.
- **Report a question:** tell the admins when an answer looks wrong or the wording is unclear.
- **Account settings:** change your name and password, connect GitHub or Google, and delete your account (confirmed by email).

**For contributors**

- **Propose questions:** write one with the same editor and live preview admins use, or import a JSON file next to a guide to the format.
- **Improve existing ones:** propose an edit to any live question, starting from player reports and the list of questions players get wrong most.
- **Propose a category:** name it, add its questions, and send it all for review together.
- **My submissions:** where each proposal stands, with the admin's notes on anything sent back. Fix it and resubmit.

**For admins**

- **Dashboard:** totals, and "questions to fix": the published questions players get wrong most often.
- **Question editor:** a form with a live preview, draft/published/archived status, duplicate detection, and JSON import and export.
- **Tracks and categories:** group categories into tracks (each with its own section and mixed quiz), publish them and set their order.
- **Users:** search, change roles, ban with a reason and an end date, and sign a user out everywhere.
- **Reports inbox:** player reports, to resolve or dismiss.
- **Review queue:** contributors' proposals, item by item, with a field-by-field diff for edits. Approve, fix it yourself and approve your version, or send it back with a note, then apply all decisions at once. Nothing a contributor writes goes live without approval.

**Under the hood**

- **Server-side grading:** answers and explanations never reach the browser before you answer.
- **Look and sound:** the [Sweetie 16](https://lospec.com/palette-list/sweetie-16) palette in dark and light themes (contrast checked to WCAG AA), 8-bit sound effects synthesized with Tone.js, and full keyboard play.
- **Tests:** unit and integration tests against an in-memory MongoDB, plus Playwright end-to-end tests with axe accessibility checks. CI runs them all.

## Tech stack

| Area      | What it uses                                                                                                                                                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, React 19, React Compiler), TypeScript                                                                         |
| API       | [tRPC](https://trpc.io) + [TanStack Query](https://tanstack.com/query), [Zod](https://zod.dev)                                                              |
| Data      | [MongoDB](https://www.mongodb.com) (official driver, no ORM)                                                                                                |
| Auth      | [Better Auth](https://better-auth.com): email and password, magic links, GitHub, Google, roles and bans                                                     |
| UI        | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), [pixelarticons](https://pixelarticons.com) |
| Content   | Markdown via react-markdown, code highlighting via [Shiki](https://shiki.style)                                                                             |
| Email     | Nodemailer over Gmail SMTP, templates in React Email                                                                                                        |
| Tooling   | [Bun](https://bun.sh), ESLint, Prettier, Vitest, Playwright, Husky + commitlint                                                                             |

## Getting started

### Requirements

- **[Bun](https://bun.sh) 1.4 or newer.** It's the package manager and runs the scripts.
- **A MongoDB replica set.** Better Auth uses transactions, which need one. Two easy options:
  - A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (every Atlas cluster is a replica set).
  - A local single-node replica set, for example with Docker:
    ```bash
    docker run -d --name devquiz-mongo -p 27017:27017 mongo:8 --replSet rs0
    docker exec devquiz-mongo mongosh --quiet --eval "rs.initiate()"
    ```
    Then use `MONGODB_URI=mongodb://localhost:27017/?replicaSet=rs0&directConnection=true`.

### Setup

```bash
git clone https://github.com/iknevo/dev-quiz.git
cd dev-quiz
bun install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable                                 | Needed? | What it is                                                                                         |
| ---------------------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                            | yes     | Your replica set's connection string                                                               |
| `MONGODB_DB`                             | no      | The database name (default `dev-quiz`)                                                             |
| `BETTER_AUTH_SECRET`                     | yes     | 32+ random characters: `openssl rand -base64 32`                                                   |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | yes     | `http://localhost:3000` locally                                                                    |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`       | no      | For sending real emails. Without them, emails (and their links) are printed to the dev server log. |
| `GITHUB_CLIENT_*`, `GOOGLE_CLIENT_*`     | no      | OAuth apps. Each sign-in button only appears when its keys are set.                                |

Then create the indexes, load the questions and start the app:

```bash
bun run db:indexes
bun run db:seed        # 11 categories and ~190 questions; safe to re-run, it never overwrites
bun run dev            # http://localhost:3000
```

To get into the admin area, sign up in the app (the verification link appears in the terminal if you haven't set up Gmail), then promote yourself:

```bash
bun run admin:promote you@example.com
```

Sign out and back in, and **Admin** appears in the account menu. To let someone propose questions without admin rights, open **Users**, then their actions menu, **Role**, **Contributor**; **Contribute** then appears in their account menu.

## Scripts

| Command                         | What it does                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `bun run dev`                   | Start the dev server                                                             |
| `bun run build` / `start`       | Production build and server                                                      |
| `bun run lint`                  | ESLint                                                                           |
| `bun run format`                | Prettier (also sorts imports and Tailwind classes)                               |
| `bun run typecheck`             | Generate Next.js route types and run `tsc`                                       |
| `bun run test`                  | Vitest unit and integration tests (starts its own in-memory MongoDB)             |
| `bun run e2e`                   | Playwright: builds the app and runs it against an in-memory MongoDB on port 3123 |
| `bun run db:indexes`            | Create the MongoDB indexes                                                       |
| `bun run db:seed`               | Load the tracks, categories and questions in `src/scripts/data/`                 |
| `bun run db:migrate:tracks`     | Give categories from before tracks a track ("Web development"). Idempotent       |
| `bun run admin:promote <email>` | Make a user an admin (`--demote` reverses it)                                    |

The tests never touch your own database. The end-to-end run needs Chromium once: `bunx playwright install chromium`.

## Project structure

```
src/
├── app/            # Routes: each page checks access, loads data and composes features
├── features/       # One folder per feature: components, hooks, server code, types
│   ├── core/       # Shared domain: categories, questions, attempts, stats
│   ├── quiz/       # The play loop and grading
│   ├── learner/    # Review, profile, saved questions, reports
│   ├── admin/      # Dashboard, question editor, import, users, reports inbox
│   └── auth/       # Sign-in pages, guards, account settings
├── components/     # ui/ (restyled shadcn), common/, form/, icons/, backgrounds/
├── services/       # tRPC setup, email, sound effects
├── lib/            # Env, MongoDB client, Better Auth config
└── scripts/        # Seed, indexes, promote-admin, and the seed data
e2e/                # Playwright specs
```

Features import from shared folders and `features/core`, never from each other. [`CLAUDE.md`](CLAUDE.md) documents the conventions and design decisions in detail, for people and coding agents alike.

## Adding questions

Questions use a simple JSON format, which works both for the admin **Import** page and for the seed:

```json
{
  "version": 1,
  "category": "javascript",
  "questions": [
    {
      "type": "single",
      "prompt": "What does this log?",
      "code": { "lang": "js", "source": "console.log(typeof null);" },
      "options": ["null", "object", "undefined"],
      "correct": [1],
      "explanation": "A long-standing quirk: `typeof null` is `\"object\"`.",
      "difficulty": "easy",
      "tags": ["types"],
      "references": [
        {
          "title": "typeof",
          "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof"
        }
      ]
    }
  ]
}
```

- **`type`:** `single`, `multiple` (several correct options) or `true_false`.
- **`correct`:** zero-based indexes into `options`.
- **`code` and `references`:** optional.

To add questions to the seed, put a file like this in `src/scripts/data/` and list it in [`seed-data.ts`](src/scripts/data/seed-data.ts). `bun run test` validates every seed file.

## Deploying

[`DEPLOY.md`](DEPLOY.md) is a step-by-step checklist for Vercel, MongoDB Atlas and Gmail, including the OAuth callback URLs and a smoke test.

## Contributing

Issues and pull requests are welcome. Before opening a PR, run:

```bash
bun run format && bun run lint && bun run typecheck && bun run test
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org) (`feat(quiz): …`, `fix(auth): …`), which a commit hook enforces.

## License and credits

DevQuiz is released under the [MIT License](LICENSE).

Some files come from other projects and keep their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). In particular:

- **The Pixel Blast background** (`src/components/backgrounds/pixel-blast.tsx`) is from [React Bits](https://reactbits.dev) under **MIT + Commons Clause**. You can use it as part of this app, but you can't sell or redistribute the component on its own.
- **The UI components** in `src/components/ui/` started from [shadcn/ui](https://ui.shadcn.com) (MIT).
- **The HTML, CSS, JavaScript, Network, Performance, Testing and Web fundamentals questions** are adapted from h5bp's [Front-end Developer Interview Questions](https://github.com/h5bp/Front-end-Developer-Interview-Questions) (MIT).

Also thanks to [GrafxKid](https://lospec.com/palette-list/sweetie-16) for the Sweetie 16 palette, and to [pixelarticons](https://pixelarticons.com) for the icons.
