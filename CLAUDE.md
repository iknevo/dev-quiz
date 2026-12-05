# DevQuiz

A pixel-art quiz app where developers practice frontend, backend, React, Next.js and more. It grew out of a small React quiz, whose 15 questions are the seed's `react-legacy.json`. The point is **learning**: an explanation after every answer, review of mistakes, and accuracy per category. Guests can play; signing in saves progress. Admins manage users, categories and questions.

- **Out of scope for v1:** spaced repetition, XP, levels and leaderboards, AI-generated questions, CSV import, typed or coding answers, candidate screening, and i18n.

@AGENTS.md

## Status

| Phase                                                                                                 | State        |
| ----------------------------------------------------------------------------------------------------- | ------------ |
| 0. Scaffold (Next 16.5, Bun, tRPC, Mongo, shadcn Base UI, CI)                                         | ✅ committed |
| 1. Pixel design system (Sweetie 16, restyled ui, icons, Tone.js sounds, `/styleguide`)                | ✅ committed |
| 2. Auth (Better Auth, Gmail email, auth pages, account menu, guards)                                  | ✅ committed |
| 3. Categories and question manager (admin), JSON import/export, seed of the 15 legacy React questions | ✅ committed |
| 4. Quiz play loop                                                                                     | ✅ committed |
| 5. Learner area: review mistakes, profile stats                                                       | ✅ committed |
| 6. Admin users and dashboard                                                                          | ✅ committed |
| 7. Hardening (error/404 pages, headers, a11y, e2e in CI); deploy pending, see `DEPLOY.md`             | ✅ committed |
| 8. Settings, references, topic and mixed quizzes, weak topics, saved questions, question reports      | ✅ committed |
| 9. Contributor role and admin review queue                                                            | ✅ committed |
| 10. Tracks: category groups with their own section and mixed quiz                                     | ✅ committed |

- **Content:** schemas, types and services for categories and questions live in `features/core` (`types/` is pure Zod, so scripts can import it). The admin UI and the `admin` tRPC router live in `features/admin`. Shared rendering is in `components/common/markdown.tsx` and `code-block.tsx` (Shiki, with a Sweetie 16 CSS-variables theme), plus `features/core/components/question-card.tsx`.
- **Duplicates:** a question's `contentHash` is the normalized prompt plus its code. Import and create both refuse a duplicate.
- **Quiz:** `features/quiz`. The server grades answers, and nothing sent before an answer contains `correctOptionIds` or the explanation. Each item stores `servedAt`, so timed mode is judged by server time (30 s plus 2 s grace) and a reload can't restart the timer. Guests are keyed by the httpOnly `dq_guest` cookie, which `quiz.start` sets. Their attempts have `expiresAt` and are deleted by a TTL index after 24 h. Use `playerProcedure` for anything a guest may call. A missing or foreign attempt is NOT_FOUND.
- **Learner:** `features/learner` (the `learner` router, `/profile` and `/review`). `/profile` and the admin user page show the player's stats as tabs (`ProfileTabs` in `features/core`): the server renders every panel, and the active tab is kept in `?tab=` with `replaceState`, so history's page links carry `tab=history`. Per-user stats live in `userQuestionStats` and are written at answer time by `recordAnswer` in `features/core/server/user-stats.service.ts`. A wrong answer or a timeout sets `needsReview`, and the next correct answer clears it. A review is an attempt with `mode: "review"`, made of flagged questions that are still published, and started by `quiz.startReview`. Shared stored shapes (attempts, user stats) live in `features/core`.
- **Guest claim:** a signed-in request that still carries `dq_guest` claims that browser's guest attempts. They lose `expiresAt` and their answers are replayed into the user's stats. This is a middleware on `playerProcedure` and `learnerProcedure` in `services/trpc/init.ts`. Use `learnerProcedure` for signed-in learner routes.
- **Admin users:** `/admin/users` and `/admin/users/[id]` (`admin.users.*`). Reads come straight from Better Auth's `user` collection (`usersCollection`), so one search covers name or email. Writes (role, ban, unban, sign out everywhere) go through `auth.$context.internalAdapter`, the same calls the admin plugin makes, so no admin cookie is needed and they're testable. A ban also deletes the user's sessions, and Better Auth refuses their next sign-in (`BANNED_USER`). Admins can't change their own role or ban themselves, and must demote an admin before banning them. The first admin still comes from `bun run admin:promote`.
- **Dashboard:** `/admin` (`admin.dashboard`) shows totals (pending reviews and open reports included), plus "questions to fix" (`getQuestionsToFix`): published questions with at least 5 answers (`MIN_ANSWERS_TO_JUDGE`) and under 50% correct (`FIX_ACCURACY_BELOW`), lowest accuracy first. Contributors see the same list at `/contribute/to-fix`.
- **Player stats** (`getOverview`, `getHistory`) and their components (`StatTiles`, `CategoryProgressList`, `HistoryTable`) live in `features/core`, shared by `/profile` and the admin user page. Pass `links={false}` or `linkResults={false}` on admin views.
- **Settings:** `/settings` (`features/auth/components/settings/`) changes the name (`updateUser`) and password (`changePassword`, or the `auth.setPassword` tRPC route for magic-link and OAuth users, since Better Auth's `setPassword` is server-only), and connects or disconnects GitHub and Google (`linkSocial` / `unlinkAccount`; link errors come back as `/settings?via=link&error=…`).
- **Account deletion:** always confirmed by an emailed link (`user.deleteUser.sendDeleteAccountVerification`, the `delete` kind on `/check-email`). Its `beforeDelete` refuses admins (`ADMIN_CANNOT_DELETE`) and calls `deleteUserData` (`features/core/server/user-data.service.ts`), which deletes the user's attempts, stats, bookmarks, reports and submissions and clears `questions.authorId`. Any new per-user collection must be added there. Success lands on `/sign-in?deleted=1`; a failed link (expired, other browser) is turned into a 302 to `/settings?delete=failed` by the `hooks.after` in `src/lib/auth.ts`.
- **References:** questions have up to 5 optional `references` ({title, http(s) url}), edited in the form and carried by import/export. Old documents have none, so read them as `?? []`. They're revealed with the explanation (`ItemResult`, `ResultItem`), never in `PlayQuestion`.
- **Tracks:** every category belongs to a track (`tracks` collection, `categories.trackId`), managed at `/admin/tracks` (`admin.tracks.*`, `features/core/server/tracks.service.ts`). A category is **playable** only while it and its track are published: every playable read goes through `playableCategoryDocs` / `playableCategoryIds` / `getPlayableCategoryDoc` in `categories.service.ts`, so never filter on `categories.isPublished` alone. `/play` shows one section per track (`quiz.tracks`), with a search box that filters them as you type (`PlayCatalog`, `matchesQuery` in `features/quiz/utils/catalog-search.ts`: forgiving about case, spaces and word order). Category `order` counts within its track. Databases from before tracks need `bun run db:migrate:tracks` (idempotent; `migrateTracks` in `features/core/utils/migrate-tracks.ts`), which puts every category without a track in "Web development" (slug `webdev`, since the `web` slug is a category).
- **Topic and mixed quizzes:** `quiz.start` takes an optional `tag`, and exactly one of `categorySlug` and `trackSlug`: a mixed quiz draws from one track (`/play/mix?track=…`, `?tag=` preselects a topic; without `track` it goes to the only track or back to `/play`; `mix` is a reserved category slug). Attempts store `tag`, a mixed quiz's `trackId` and, for reviews, `reviewSource`; older mixed attempts have no `trackId`, read "Mixed" and can't be replayed. Every label (HUD, results, history) comes from `attemptLabel` in `features/core/utils/attempt-label.ts`, and results carry a `replay` input that "Play again" sends back unchanged.
- **Weak topics:** `getWeakTopics` sums a player's stats per track and tag over playable questions (at least 3 answers, under 80%). Shown on `/profile` and the admin user page, each linking to `/play/mix?track=…&tag=…`.
- **Saved questions:** the `bookmarks` collection (unique per user and question), `learner.bookmarks.*`, `BookmarkToggle` in the quiz runner and results (signed-in only; `AttemptState.isGuest`), and `/saved`, which starts `quiz.startReview({ source: "bookmarks" })`.
- **Question reports:** `learner.reportQuestion` takes a reason and note for a published question the player has answered. A partial unique index allows one _open_ report per player and question (a duplicate is CONFLICT). Admins triage them at `/admin/reports` (`admin.reports.*`); the dashboard counts open ones, and the question's edit page shows a notice.
- **Roles:** `user < contributor < admin` (`ROLES`, `toRole`, `hasRole` in `features/core/types/user.types.ts`; an unknown stored role reads as `user`). Each role can do everything the ones before it can, so `protect({ role: "contributor" })` and `contributorProcedure` let admins in too. Admins set roles from the users table's Role submenu (`admin.users.setRole`). Show a role with `RoleBadge`.
- **Contributors:** `/contribute/*` (`features/contribute`, the `contribute` router). Contributors propose new questions, edits to any published question (answer key included), new categories with their questions, and JSON imports, and get read-only views of the question bank, open player reports (`contribute.reports` strips the reporter: contributors never see player details) and "questions to fix". Everything they read is what players see: published questions in published categories (`listQuestions({ categoryIds })`, `listReports({ publishedOnly })`). **Nothing they write touches `questions` or `categories` until an admin approves it.**
  - Proposals live in the `submissions` collection (`features/core/server/submissions.service.ts`, types in `features/core/types/submission.types.ts`). A submission is a batch (`kind`: question, edit, import, category) of embedded items, plus a proposed category for `category` batches. Items and the category each have `pending | changes_requested | approved | declined`, a `note` and a `version`; the batch `status` is derived from them on every write (`draft` only while a category is being built; `declined` when nothing in it was approved). A batch holds at most 500 items (what one review can decide). Drafts don't reserve their category slug; `submitDraft` checks it.
  - An item's `fields.categoryId: null` means "the batch's proposed category". An edit stores a `base` snapshot of the live question (with `updatedAt`), which drives the diff and the "changed since" warning. A contributor has at most one open edit per question.
  - Writes re-save the whole document, guarded by `updatedAt`, so concurrent changes are a CONFLICT. Admin decisions carry the item `version` they saw, so an item revised mid-review can't be approved unseen.
  - Admins review at `/admin/review` and `/admin/review/[id]` (`admin.review.*`; the mutation is `decide`, since `apply` is reserved by tRPC). `applyDecisions` runs in one Mongo transaction: an approved category is created first (published with its first approved question), new items are inserted as published with the contributor as `authorId`, and edits overwrite the live question but keep its `status`, `stats` and `authorId`. Any item that can't go live (duplicate, deleted target, missing category) fails the whole call with a per-item message. An edit whose live question changed after it was proposed can't be approved as is (it would undo that change): the admin edits and approves to merge, or sends it back. Changing the answer key doesn't reset stats; the review screen only warns.
  - An admin can **decline** an item or a proposed category (`decision: "decline"`) with a required reason, stored as its `note`. Declined is final like approved: it can't be revised, and it no longer holds an open edit or a category slug. Declining a category declines its questions that aren't live, and a proposed category can't be left with every question declined.
  - Instead of sending an item back, an admin can **edit and approve** it: the decision carries `fields` (approve only), which replace the proposal before any check and set `editedBy`. The contributor sees `editedByAdmin`.
  - The review screen is a focus mode: `AdminNav` hides itself on `/admin/review/[id]`, items sit in a chip strip, and the decision buttons live in the sticky bottom bar. `QuestionEditor` lays out its preview with a container query (`@4xl`), so it fits narrow panels too.
  - The shared authoring pieces are in `features/core/components`: `QuestionEditor` (the form, with `showStatus` for admins only), `CategoryFields`, `JsonImport` (drop zone, server check, preview table) and `QuestionsToFix`. `checkImport` takes an `ImportScope`: `any` (admins), `published` (contributors) or `proposed` (a draft category, where every row goes).
- **Scripts:** `bun run db:indexes` creates the indexes. `bun run db:migrate:tracks` gives pre-tracks categories a track (run it before deploying tracks). `bun run db:seed` loads the packs in `src/scripts/data/seed-data.ts` and never overwrites existing documents. It also runs `migrateCatalog` (`features/core/utils/migrate-catalog.ts`), which moves React and Next.js from Web development to Frontend frameworks and deletes the old empty Frontend/Backend placeholder categories in databases seeded with the one-track catalog.
- **Seed packs:** one per track, in `src/scripts/data/<track>/`:
  - `index.ts` (`definePack`: the track, its categories, its files, a tag vocabulary per category and the allowed reference hosts), a `README.md` (sources with licenses, version pins, and each category's syllabus with target counts and tags), and one v1 import file per category.
  - The legacy files are `react-legacy.json` (the 15 React questions) and `h5bp/*.json` (the h5bp front-end interview questions; see `h5bp/README.md`). They are marked `legacy: true`.
  - New questions follow `src/scripts/data/AUTHORING.md`. `seed-data.test.ts` enforces schema, duplicates, 35+ questions at every difficulty per published category (`PENDING_TOP_UP` lists the exceptions), answer-position balance, the tag vocabulary and the reference hosts.
  - `bun run seed:links [track…]` checks that every reference URL resolves. It needs the network, so it isn't in CI.

## Commands

```bash
bun run dev            # the user usually has this running on :3000; leave it alone
bun run lint           # eslint (flat config: eslint-config-next core-web-vitals + typescript)
bun run format         # prettier (trivago import sort + tailwind class sort)
bun run typecheck      # next typegen && tsc
bun run test           # vitest (src/**/*.test.ts); `bun test` runs the same suite via bunfig.toml
bun run e2e            # Playwright: in-memory Mongo + production build on :3123 (E2E_SKIP_BUILD=1 reuses .next)
bun run admin:promote <email> [--demote]
```

Before saying a change is done, run lint, typecheck and test, and `format` first. The Husky pre-commit hook runs eslint --fix and prettier on staged files, and commitlint enforces conventional commits.

## Architecture (feature-based)

- **`src/app/`** holds the pages and layouts themselves: a `page.tsx` checks access with `protect()`, prefetches, and composes feature components. There are no per-feature `routes/` folders (that pattern came from the React app).
- **`src/features/<x>/`** contains `components/ hooks/ server/ services/ types/ utils/ providers/`. Features import from `components/`, `lib/`, `hooks/`, `utils/` and `features/core`, never from each other's internals. `features/auth` exports guards and `UserMenu` for others to use.
- **`src/components/`**:
  - `ui/` is shadcn on Base UI, restyled pixel. We own these files.
  - `common/` holds shared pieces: PixelFrame, SegmentedProgress, Kbd, ThemeToggle, VolumeControl, SiteHeader, UserAvatar.
  - `form/` has TextField, which is wired to react-hook-form and gets the password toggle automatically.
  - `icons/` is the only place icons are imported from.
  - `backgrounds/` holds React Bits components.
- **Server code** lives in `services/` or `server/` folders and starts with `import "server-only"`. Scripts in `src/scripts/` must not import server-only modules; they open their own `MongoClient`.
- **tRPC:**
  - `src/services/trpc/init.ts` defines `publicProcedure`, `protectedProcedure` and `adminProcedure`; the context carries the Better Auth `session`.
  - Feature routers are merged in `services/trpc/root.ts`.
  - Wrap `useTRPC().x.queryOptions()` in a feature `hooks/` file.
  - Server-side prefetching goes through `services/trpc/server.tsx` (`trpc`, `prefetch`, `HydrateClient`, `caller`).
- **Env:** `src/lib/env.ts` (t3-env). `EMAIL_TRANSPORT=console` prints emails, including their links, to the server log instead of sending them.
- **Mongo:** one cached client in `src/lib/db.ts`, using the official driver with no Mongoose. Better Auth uses the same client, which enables transactions. That requires a replica set: Atlas is one, and for local tests use `MongoMemoryReplSet`.

## Auth

- **Config:** `src/lib/auth.ts`, with email and password (verification required, and signing in unverified resends the link), magic link, GitHub and Google (only included when their env keys are set), the admin plugin, and rate limiting stored in the database.
- **Pages:** `src/app/(auth)/*`, using a two-column `AuthLayout` from `features/auth/components`. The left panel is the Pixel Blast background and follows the theme.
- **Email-sent page:** sign-up, magic links, password reset and unverified sign-ins all go to `/check-email?type=verify|magic|reset&email=…&next=…`.
- **Server guards:** one `protect()` in `features/auth/utils/session.ts`, called at the top of each page route (never only in a layout, which doesn't re-render on navigation):
  - `await protect({ returnTo })` for any signed-in user, `protect({ role: "admin", returnTo })` for admins, and `protect({ guestOnly: true, returnTo: next })` on sign-in and sign-up.
  - Non-admins get a 404, not a 403, because `forbidden()` is still experimental.
  - `src/proxy.ts` (Next 16's replacement for middleware) only does optimistic cookie redirects; data is guarded by the tRPC procedures.
- **Client calls:** always wrap browser auth calls as `await authCall(() => authClient.x(...))`. Better Auth throws on network failure, and the wrapper turns that into `{ error }`. Turn errors into text with `authErrorMessage(error)`.
- **Redirect targets:** pass them through `safeRedirect()`.
- **Banned sign-ins:** every path ends at `/sign-in?error=BANNED_USER&ban=<token>`, which shows the ban's reason and end date from the database.
  - The admin plugin's `bannedUserMessage` returns a token signed with `BETTER_AUTH_SECRET` (`src/lib/ban-token.ts`). The page verifies it and never shows text from the URL, so a crafted link can't put words on our page.
  - Password sign-in redirects there from the form. Magic-link and verify-email links get there through a `hooks.after` in `src/lib/auth.ts`, which returns a real 302 (throwing `ctx.redirect` there keeps the original 403). OAuth gets there through Better Auth's own error redirect.
  - Our `errorCallbackURL`s are `/sign-in?via=oauth|magic`. Don't preset `?error=` in them: Better Auth adds its own `error`, and a duplicate arrives as an array.

## UI conventions

- **Theme:** the Sweetie 16 palette is in `src/app/globals.css` as `--sw-0` to `--sw-15`, mapped onto shadcn tokens, plus `success*`, `destructive-strong`, `warning` and `pixel-shadow`. Dark is the default. The contrast of every token pair was checked to WCAG AA, so keep it that way.
- **Pixel utilities:** `pixel-shadow`, `pixel-shadow-sm`, `pixel-press`, `pixel-inset`, `pixel-border`, `pixel-label`, `bg-dither` and `pixelated`, and the animations `animate-blink`, `animate-shake`, `animate-pop` and `animate-pixel-spin`.
- **Fonts:** Jersey 10 (`font-pixel`) only for UI chrome. `pixel-label` (uppercase) is for buttons, badges, the HUD and labels, and `pixel-heading` (mixed case) is for h1–h3. Both use `font-size-adjust: cap-height 0.7`, because Jersey is condensed with short caps; keep the usual size classes. Silkscreen and Pixelify Sans were dropped: their digits (5 vs S) were hard to read. Content uses Geist, and code uses Geist Mono.
- **Icons:** pixelarticons, imported from `@/components/icons`. They are only always sharp at **24 or 48px** (`size-6`, `size-12`); some blur at 12px.
- **Toasts:** the built-in Base UI toast, used as `toast.add({ type, title, description })` from `@/components/ui/toast`. No sonner.
- **Sounds:** Tone.js through `useSfx().play(name)`, with the sounds defined in `src/services/sfx/sounds.ts`. Primitives never play sounds themselves.
- **`cn` package:** `cn` comes from the `cn` package by shadcn. Like tailwind-merge, it **drops `leading-*` when a `text-*` size class is also passed**, so set line-height inline when it matters.
- **List filters:** use `FilterBar` (`components/common/filter-bar.tsx`): search on its own line, dropdowns (`OptionSelect className="w-full"`) in an even grid below. Don't lay out filters in a free-wrapping row.
- **Segmented controls:** `SegmentedControl` fills the width on phones with equal segments; put counts in an option's `hint` (second line), not in its label. When the options are more than three or longer than a word (status filters), pass `selectOnMobile` so phones get a full-width dropdown instead.
- **Data tables:** put a `RefreshButton` (`components/common/refresh-button.tsx`) in the table's `PixelFrame` actions. Pass the query's `refetch` and `isFetching` (it spins while any fetch runs); leave them out on server-rendered tables and it calls `router.refresh()`.
- **Navigation:** navigate with `<Link>` (menus use `DropdownMenuLinkItem render={<Link href=… />}`), or `useNavigate()` from `@/hooks/use-navigate` after an action. Never a bare `router.push`: `NavigationProgress` (mounted in the root layout) shows a bar for link clicks and `useNavigate`, because most routes render on the server and aren't prefetched, so a click would otherwise look ignored.
- **Links that look like buttons:** use `<Link className={buttonVariants()}>`, not `<Button render={<Link/>}>`, which gives the link the wrong role.
- **Adding shadcn components:** `components.json` lists phosphor as the icon library, so swap any phosphor imports for `@/components/icons` after `shadcn add`. Base UI menu labels must sit inside a `DropdownMenuGroup`, or opening the menu crashes.
- **React Bits:** add components with `bunx shadcn add @react-bits/<Name>-TS-TW` (the registry is in `components.json`), move them into `components/backgrounds/`, and keep the license note (MIT + Commons Clause). Pixel Blast forces `relative` on its root, so position it with a wrapper div.

## Verifying changes (lessons learned)

- **Integration tests** start Mongo through `src/test/test-db.ts`. Bun's runner (`bun test`) shares one module registry across test files, and `@/lib/env` reads `process.env` once, on first import. So `src/test/bun-preload.mjs` starts the replica set and sets the test env (`src/test/test-env.mjs`) before any file loads, stubs `server-only`, and stops it at the end. Any test, even a unit test, may then import env-reading modules.
- **End-to-end tests live in `e2e/`** and run with `bun run e2e`; CI runs them too. `e2e/global-setup.ts` starts a `MongoMemoryReplSet`, seeds it, builds, and runs `next start -p 3123` with overrides: `EMAIL_TRANSPORT=console`, `EMAIL_OUTBOX_FILE` (helpers read links from it), and `AUTH_RATE_LIMIT=off`, because sign-up allows 3 per 10 s per IP. Never point them at Atlas or Gmail. The server log path is printed at startup.
- **Playwright gotchas:** use `getByRole("main")`, not `locator("main")`, because streaming briefly keeps a hidden copy of the page. `pixel-label` text is uppercased by CSS, and textContent has no spaces between `<dt>` and `<dd>`, so match case-insensitively with `\s*`.
- **`loading.tsx` turns 404s into 200s:** once a loading screen streams, `notFound()` can only change the UI, not the status. Don't add one to routes that 404 for privacy (quiz attempts, admin, `/play/[slug]`). Loading screens render a `<div>`, never `<main>`. A `loading.tsx` also wraps every child route, so `/play`'s lives in the `(index)` route group to keep it off `/play/[slug]` and `/play/mix`. Dynamic routes without one aren't prefetched at all (and nothing is prefetched in dev), which is what the navigation bar covers.
- **Leave the user's dev server on :3000 alone.** Next 16 refuses a second `next dev` in the same folder. Read-only screenshots against :3000 are fine.
- **Stop background processes by PID.** `pkill -f "<pattern>"` also matches the shell running the command and kills it.
- **Headless WebGL** (Pixel Blast) needs `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- **Next 16.5 changes things.** Read `node_modules/next/dist/docs/` before using an API you're unsure of.

## Git

- Conventional commits, split into logical commits.
- **Never add a `Co-Authored-By` trailer or any other Claude attribution.**
- Commit only when the user asks.
