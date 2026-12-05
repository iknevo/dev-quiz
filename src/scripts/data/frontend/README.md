# Frontend frameworks track

Track `frontend` · "Frontend frameworks" · icon `code` · color `sw-11` · "React, Next.js, TypeScript, Vue, Angular, Svelte, state management and Tailwind."

React (with the 15 legacy questions, `../react-legacy.json`) and Next.js moved here from Web development. `migrateCatalog` moves them in databases seeded before the move.

**Pins:**

- React 19 (the app runs 19.3), including Actions, `use`, `useActionState`, `useOptimistic`, the React Compiler and Server Components.
- Next.js 16 App Router: the version this repo runs, 16.5, whose docs are in `node_modules/next/dist/docs/`. Read them; they are newer than most training data.
- TypeScript 5.9.
- Vue 3.5 (Composition API, `<script setup>`), Pinia, and the current Vue Router (5 on router.vuejs.org; pin the version where 4 and 5 differ).
- Angular 22 (standalone components, signals, built-in control flow; zoneless by default since 21, OnPush by default since 22; `linkedSignal`, `resource`/`httpResource` and Signal Forms stable).
- Redux Toolkit 2, Zustand 5, TanStack Query 5.
- Tailwind CSS 4 (CSS-first config with `@theme`).
- Svelte 5 (5.60 at authoring): runes, snippets, event attributes and `{@attach}`. Legacy syntax (`export let`, `$:`, `on:`, slots) appears only as the thing being replaced. No experimental features: `await` expressions, `hydratable`, custom renderers.
- SvelteKit 3 (3.5 at authoring): config passed to the `sveltekit()` Vite plugin (no `svelte.config.js`), `#lib` subpath imports (no `$lib`), `$app/env/private` and `$app/env/public` (the `$env/*` modules are deprecated), `$app/state` (`$app/stores` is gone), `Response.json` (the `json` helper is deprecated), matchers in `src/params.ts`, and `handleError` receiving every error. No remote functions (experimental). Read the "Migrating to SvelteKit v3" page before writing: most training data describes v2.

## Sources

| Source                                                                                                                    | License   | Use                                       |
| ------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------- |
| [react.dev](https://react.dev)                                                                                            | CC BY 4.0 | Source of truth and references            |
| `node_modules/next/dist/docs/` ([nextjs.org/docs](https://nextjs.org/docs))                                               | MIT       | Source of truth; link nextjs.org pages    |
| typescriptlang.org, vuejs.org, angular.dev, svelte.dev, redux.js.org, tanstack.com, zustand.docs.pmnd.rs, tailwindcss.com | various   | Facts and references                      |
| [sudheerj/reactjs-interview-questions](https://github.com/sudheerj/reactjs-interview-questions)                           | MIT       | Adapt (skip its outdated class-era items) |
| [FAQGURU/FAQGURU](https://github.com/FAQGURU/FAQGURU) (react, redux, vuejs, angular, typeScript topics)                   | MIT       | Adapt                                     |
| [yangshun/front-end-interview-handbook](https://github.com/yangshun/front-end-interview-handbook)                         | MIT       | Adapt                                     |

**Reference hosts:** `react.dev`, `nextjs.org`, `typescriptlang.org`, `vuejs.org`, `angular.dev`, `rxjs.dev`, `redux.js.org`, `redux-toolkit.js.org`, `tanstack.com`, `zustand.docs.pmnd.rs`, `tailwindcss.com`, `svelte.dev`, `developer.mozilla.org`.

**Code:** `tsx`/`jsx` for React and Next.js, `ts` for TypeScript and Angular (inline templates), `vue` for Vue, `svelte` for Svelte components and SvelteKit pages, `js` or `ts` for SvelteKit server files, `html` and `css` for Tailwind.

## Categories

### React (`react`), existing: 15 legacy questions plus 25 new

Don't repeat the legacy topics (`../react-legacy.json`: JSX basics, props, `useState`, `useEffect` basics, keys, lists). The new questions add:

- `rendering` (4): what triggers a render, render vs. commit, Strict Mode double rendering, purity.
- `state` (4): batching, updater functions, state as a snapshot, object and array updates.
- `effects` (4): dependencies, cleanup, "you might not need an effect", race conditions in fetching.
- `refs` (2): `useRef` vs. state, refs to DOM nodes, `ref` as a prop in React 19.
- `memo` (3): `memo`, `useMemo`, `useCallback`, and what the React Compiler changes.
- `context` (2): `createContext`, provider values and re-renders.
- `actions` (3): Actions, `useActionState`, `useOptimistic`, `useTransition`, form actions.
- `suspense` (3): `Suspense` boundaries, `lazy`, `use` with promises, error boundaries.

### Next.js (`nextjs`) · publish with this phase

- `routing` (6): `app/` conventions, `page`/`layout`/`template`, dynamic segments (`params` is a Promise), route groups, parallel and intercepting routes.
- `server-components` (6): Server vs. Client Components, `"use client"` boundaries, passing props across, `server-only`.
- `data-fetching` (5): fetching in Server Components, request deduplication, streaming with `loading.tsx` and `Suspense`.
- `caching` (6): Cache Components and `"use cache"` in 16, `cacheLife`/`cacheTag`, `revalidateTag`/`updateTag`, static vs. dynamic rendering. Verify everything in the bundled docs.
- `server-actions` (5): Server Functions with `"use server"`, form actions, revalidation after mutations, security (they are public endpoints).
- `proxy` (3): `proxy.ts` (formerly middleware), what belongs there, matchers.
- `rendering` (4): `notFound`, `redirect`, error and not-found files, `generateStaticParams`.
- `optimizations` (5): `next/image`, `next/font`, `next/link` prefetching, metadata API, Turbopack.

### TypeScript (`typescript`) · icon `keyboard` · color `sw-9`

"Types, narrowing, generics, utility types and the type system's sharp edges."

- `basics` (4): inference, `any` vs. `unknown` vs. `never`, literal types, `as const`.
- `objects` (4): interfaces vs. type aliases, optional and readonly properties, index signatures, excess property checks.
- `unions` (5): unions and intersections, discriminated unions, exhaustiveness with `never`.
- `narrowing` (5): `typeof`, `in`, `instanceof`, type predicates, assertion functions, control flow analysis.
- `generics` (6): generic functions, constraints (`extends`), defaults, inference from arguments.
- `utility-types` (5): `Partial`, `Pick`, `Omit`, `Record`, `ReturnType`, `Awaited`, `NonNullable`.
- `advanced` (5): `keyof`, `typeof` types, indexed access, mapped types, conditional types and `infer`, template literal types.
- `structural` (3): structural typing, assignability, `satisfies`.
- `config` (3): `strict` and what it enables, `noUncheckedIndexedAccess`, declaration files, type-only imports.

### Vue (`vue`) · icon `layout` · color `sw-6`

"Reactivity, components, the Composition API, templates and the Vue ecosystem."

- `reactivity` (6): `ref` vs. `reactive`, `.value`, unwrapping in templates, `computed`, losing reactivity by destructuring.
- `watchers` (4): `watch` vs. `watchEffect`, deep and immediate watchers, cleanup.
- `templates` (6): interpolation, `v-bind`, `v-on`, `v-if` vs. `v-show`, `v-for` with `key`, `v-model`.
- `components` (6): props (`defineProps`), emits (`defineEmits`), slots (named and scoped), `v-model` on components.
- `composition` (5): `<script setup>`, composables, lifecycle hooks (`onMounted`), `provide`/`inject`.
- `rendering` (3): the virtual DOM, update batching and `nextTick`, `KeepAlive`, `Teleport`.
- `router` (5): Vue Router routes, params, navigation guards, lazy routes.
- `state` (5): Pinia stores, getters, actions, `storeToRefs`.

### Angular (`angular`) · icon `shield` · color `sw-2`

"Components, signals, templates, dependency injection, routing and forms."

- `components` (5): standalone components, inputs and outputs (`input()`, `output()`), `model()`, content projection.
- `signals` (6): `signal`, `computed`, `effect`, `linkedSignal`, `resource`, signal-based inputs.
- `templates` (5): `@if`, `@for` with `track`, `@switch`, `@defer`, bindings and pipes.
- `di` (5): `inject()`, providers, `providedIn: 'root'`, hierarchical injectors, injection tokens.
- `change-detection` (5): zone.js vs. zoneless, `OnPush`, what triggers change detection.
- `routing` (5): routes, lazy loading (`loadComponent`), guards, resolvers, route params with `input` binding.
- `forms` (4): reactive vs. template-driven forms, validators, typed forms, signal forms (if stable).
- `rxjs` (5): Observables in Angular, `HttpClient`, the `async` pipe, `toSignal`/`toObservable`, unsubscribing.

### State management (`state-management`) · icon `grid` · color `sw-7`

"Local vs. global vs. server state, Redux Toolkit, Zustand and TanStack Query."

- `concepts` (6): local, global, URL and server state, derived state, prop drilling, single source of truth.
- `redux` (8): store, actions, reducers (pure, immutable), `createSlice`, Immer, `configureStore`, selectors and `createSelector`.
- `rtk-query` (4): `createApi`, cache tags, invalidation.
- `zustand` (6): `create`, selectors and re-renders, `set` merging, middleware (`persist`, `devtools`).
- `tanstack-query` (10): query keys, `staleTime` vs. `gcTime`, refetch triggers, `useMutation`, invalidation, optimistic updates, prefetching and hydration.
- `patterns` (6): choosing a tool, colocating state, normalizing data, avoiding duplicated server state.

### Tailwind CSS (`tailwind`) · icon `layout` · color `sw-11`

"Utility classes, responsive and state variants, v4 configuration and customization."

- `utilities` (6): utility-first, spacing and sizing scales, arbitrary values (`w-[37px]`), arbitrary properties.
- `variants` (7): `hover:`, `focus-visible:`, `group-*`, `peer-*`, `data-*`/`aria-*` variants, stacking variants.
- `responsive` (5): mobile-first breakpoints (`md:` means "md and up"), container queries (`@container`, `@md:`).
- `dark-mode` (3): the `dark:` variant, media vs. class strategy in v4.
- `config` (7): v4's CSS-first config, `@theme` tokens, `@import "tailwindcss"`, `@utility`, `@variant`, `@source`.
- `layout` (5): flex and grid utilities, `gap`, `space-*` vs. `gap`.
- `practices` (4): class composition (`clsx`, `tailwind-merge` conflicts), extracting components vs. `@apply`, class detection (no dynamic class names).
- `performance` (3): only generating used classes, how scanning works.

### Svelte (`svelte`) · icon `zap` · color `sw-3`

"Runes, components, templates, snippets and shared state in Svelte 5."

- `state` (6): `$state`, deep reactivity (proxies), `$state.raw`, `$state.snapshot`, reassigning vs. mutating, `$state` class fields.
- `derived` (4): `$derived`, `$derived.by`, dependency tracking, overriding a derived value.
- `effects` (5): `$effect` vs. `$effect.pre`, teardown, synchronous-read tracking, `untrack`, when not to use an effect.
- `props` (5): `$props`, defaults and rest props, `$bindable`, `$props.id`, mutating props.
- `templates` (6): `{#if}`, keyed `{#each}`, `{#await}`, `{#key}`, `{@html}` and its risk, `{@const}`, `class` and `style` directives, class objects and arrays.
- `events` (4): `onclick` attributes, callback props instead of `createEventDispatcher`, removed modifiers, `bind:`.
- `snippets` (4): `{#snippet}`, `{@render}`, `children`, snippets as props in place of slots.
- `shared-state` (4): `writable`, `readable` and `derived` stores, `$store` auto-subscription, `setContext`/`getContext`, state in `.svelte.js` modules.
- `lifecycle` (3): `onMount` and its cleanup, `tick`, `mount`/`hydrate`, `{@attach}`.

### SvelteKit (`sveltekit`) · icon `box` · color `sw-4`

"Routing, load functions, form actions, hooks and rendering in SvelteKit 3."

- `routing` (6): `src/routes`, `+page`/`+layout`, `[param]`, `[...rest]`, `[[optional]]`, `(group)`, `+error.svelte`, matchers in `src/params.ts`.
- `load` (7): universal (`+page.js`) vs. server (`+page.server.js`) load, the `data` prop, `parent()`, `depends`/`invalidate`/`refreshAll`, the `fetch` passed to load, streaming promises.
- `form-actions` (6): default vs. named actions, `fail()`, `redirect()`, `use:enhance`, progressive enhancement.
- `server` (5): `+server.js` handlers, `Response.json`, `error()`, server-only modules.
- `hooks` (4): `handle`, `event.locals`, `handleFetch`, `handleError`.
- `rendering` (5): `ssr`/`csr`/`prerender` page options, adapters (`adapter-auto`, `-node`, `-static`), SPA mode, `trailingSlash`.
- `navigation` (4): `goto` and its options, link preloading options, `page` from `$app/state`, `beforeNavigate`/`afterNavigate`.
- `config` (3): `sveltekit()` plugin options in `vite.config.js`, `$app/env/private` vs. `$app/env/public`, the `#lib` import.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs. A separate agent then fact-checked each file: it compiled TypeScript with `tsc`, ran React, Vue, Angular signals, Redux Toolkit, Zustand and TanStack Query code, compiled Tailwind classes, and checked computed styles in Chromium. A maintainer reviewed a sample. The Next.js questions follow the Next 16.5 docs bundled in `node_modules/next/dist/docs/`.

A few questions were adapted from **[FAQGURU/FAQGURU](https://github.com/FAQGURU/FAQGURU)** (MIT, © 2018-Present FAQGURU), rewritten for current versions and corrected against the docs:

- `topics/en/vuejs.md`:
  - computed vs. method
  - calling a child component's function (became `defineExpose`)
  - one-way data flow (became mutating a prop)
  - communication channels (became the claim that emitted events don't bubble)
- `topics/en/angular.md`:
  - route guards (became a functional `CanActivateFn` returning a `UrlTree`)
  - pipes (became pure pipes)
  - Promise vs. Observable (became the cold `HttpClient` Observable)
  - services (became a root-provided service)

The Svelte and SvelteKit questions are original, written against the svelte.dev docs for Svelte 5.60 and SvelteKit 3.5. A separate agent fact-checked each file:

- **Svelte:** it compiled every snippet with `svelte/compiler` and ran each behavior question under happy-dom (`mount`, `flushSync`) or `svelte/server`. It checked older releases where a question pins a version (the effect teardown behavior since 5.23).
- **SvelteKit:** it settled questions the docs leave open (server-only module paths, `goto` with an unknown path, errors thrown in `+server.js`) by reading the `@sveltejs/kit` 3.5 source.

Everything else is original. The 15 questions in `../react-legacy.json` come from the React quiz DevQuiz grew out of.
