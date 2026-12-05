# Web development track

Track `webdev` · "Web development" (`DEFAULT_TRACK` in `features/core/utils/migrate-tracks.ts`).

Most questions come from h5bp (`../h5bp/`, see its README; the files are marked `legacy`). This folder holds the **top-ups** that bring every category to 40 or more, plus two new categories. Top-up files are named `<category>.json` and sit next to this README. They follow AUTHORING.md, so their tags come from the vocabularies below (the h5bp files keep their own tags).

**Pins:** the HTML Living Standard and CSS as Baseline "widely available" (say when something is newer), ES2024+, WCAG 2.2 AA, and the current OWASP Top 10.

## Sources

| Source                                                                                                          | License      | Use                                |
| --------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------- |
| [MDN](https://developer.mozilla.org)                                                                            | CC BY-SA 2.5 | Facts and references (own wording) |
| [web.dev](https://web.dev)                                                                                      | CC BY 4.0    | Source of truth and references     |
| [W3C WAI](https://www.w3.org/WAI/) (WCAG 2.2, ARIA Authoring Practices)                                         | W3C license  | Facts and references               |
| [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org)                                                  | CC BY-SA 4.0 | Facts and references (own wording) |
| [yangshun/front-end-interview-handbook](https://github.com/yangshun/front-end-interview-handbook)               | MIT          | Adapt                              |
| [lydiahallie/javascript-questions](https://github.com/lydiahallie/javascript-questions)                         | MIT          | Adapt, only to fill gaps           |
| [h5bp/Front-end-Developer-Interview-Questions](https://github.com/h5bp/Front-end-Developer-Interview-Questions) | MIT          | Already adapted in `../h5bp/`      |

**Reference hosts:** `developer.mozilla.org`, `web.dev`, `w3.org`, `cheatsheetseries.owasp.org`, `owasp.org`, `html.spec.whatwg.org`, `playwright.dev`, `vitest.dev`, `testing-library.com`.

## Top-ups (don't repeat what `../h5bp/<category>.json` already asks)

### HTML (`html`): 14 + 26

- `semantics` (6): landmarks (`header`, `nav`, `main`, `aside`, `footer`), `article` vs. `section`, headings outline, `button` vs. `a`.
- `forms` (7): labels, input types, built-in validation (`required`, `pattern`, `:invalid`), `fieldset`/`legend`, form submission, `autocomplete`.
- `media` (4): `picture`, `srcset`/`sizes` (beyond the existing one), `loading="lazy"`, `video`/`track`.
- `metadata` (4): `<meta charset>`, Open Graph, `<link rel>` types, `<base>`.
- `dom` (5): `dialog`, `details`/`summary`, `template`, `popover`, the `inert` attribute.

### CSS (`css`): 37 + 3

- `modern` (3): `:has()`, container queries, cascade layers (`@layer`).

### Network (`network`): 15 + 25

- `http` (6): HTTP/2 vs. HTTP/3 (QUIC), status-code families, request anatomy, keep-alive.
- `caching` (5): `Cache-Control` directives (`no-cache` vs. `no-store`, `private`, `stale-while-revalidate`), ETags.
- `cors` (5): simple vs. preflighted requests, credentials, `Access-Control-Allow-Origin` with credentials.
- `transports` (5): `fetch` details (`AbortController`, streaming), Server-Sent Events vs. WebSockets, WebRTC basics.
- `tls` (4): HTTPS handshake (concept), certificates, HSTS, mixed content.

### Performance (`performance`): 9 + 31

- `web-vitals` (8): LCP, INP, CLS, what moves each, field vs. lab data.
- `loading` (7): critical rendering path, render-blocking resources, `defer`/`async`/`module`, `preload`/`preconnect`/`fetchpriority`, code splitting.
- `images-fonts` (5): modern formats, responsive images, lazy loading, font loading strategies.
- `rendering` (6): reflow and repaint, layout thrashing, `requestAnimationFrame`, `content-visibility`, `will-change`.
- `runtime` (5): long tasks, Web Workers, debouncing vs. throttling, memory leaks.

### Testing (`testing`): 6 + 34

- `unit` (7): test structure (arrange, act, assert), assertions, pure functions, test doubles (mocks vs. stubs vs. spies).
- `components` (7): Testing Library's philosophy, queries by role, `userEvent` vs. `fireEvent`, async UI (`findBy`).
- `e2e` (6): Playwright locators, auto-waiting, flaky tests, test isolation.
- `strategy` (7): the test pyramid vs. trophy, what to mock, coverage limits, TDD.
- `tools` (7): Vitest/Jest features (watch, snapshots and their pitfalls, fake timers), mocking modules.

### Web fundamentals (`web`): 18 + 22

- `browser` (6): what happens when you type a URL (beyond the existing one), the event loop in browsers, same-origin policy.
- `rendering` (5): rendering strategies (SSR, SSG, ISR, streaming, islands), when to pick which.
- `apis` (6): Storage (beyond the existing one), IndexedDB, Service Workers and PWAs, Intersection Observer.
- `standards` (5): Baseline, progressive enhancement in practice, feature detection, polyfills vs. transpiling.

## New categories

### Accessibility (`accessibility`) · icon `target` · color `sw-6`

"WCAG, semantics, keyboard access, ARIA, forms, color and testing for accessibility."

- `wcag` (5): POUR principles, conformance levels (A, AA, AAA), what 2.2 added (focus not obscured, target size).
- `semantics` (6): native elements first, headings and landmarks, lists and tables, the accessibility tree.
- `keyboard` (6): focus order, `tabindex` (0, -1, positive), focus visibility, skip links, keyboard traps, focus management in dialogs.
- `aria` (7): roles, states and properties, `aria-label` vs. `aria-labelledby` vs. `aria-describedby`, live regions, the rules of ARIA, "no ARIA is better than bad ARIA".
- `forms` (5): labels, error messages, required fields, grouping, autocomplete.
- `visual` (6): contrast ratios (4.5:1 and 3:1), not relying on color, text resizing and reflow, `prefers-reduced-motion`.
- `testing` (5): automated tools and their limits (axe), screen reader testing, keyboard-only testing.

### Web security (`web-security`) · icon `shield` · color `sw-2`

"XSS, CSRF, CSP, cookies, the same-origin policy, CORS and supply-chain risks in the browser."

- `xss` (7): stored, reflected and DOM-based XSS, output encoding by context, `innerHTML` vs. `textContent`, sanitizing, Trusted Types.
- `csp` (6): Content Security Policy directives, nonces and hashes, `strict-dynamic`, report-only mode.
- `csrf` (5): how CSRF works, `SameSite` cookies, CSRF tokens, checking `Origin`.
- `cookies` (5): `HttpOnly`, `Secure`, `SameSite` values, `__Host-` prefixes, third-party cookies.
- `origin` (6): same-origin policy, CORS misconfigurations, `postMessage` origin checks, clickjacking and `frame-ancestors`.
- `transport` (4): HTTPS, HSTS, mixed content, Subresource Integrity.
- `supply-chain` (4): third-party scripts, dependency risks, lockfiles, `rel="noopener"`.
- `auth-ui` (3): storing tokens in the browser, `localStorage` vs. cookies, logout and session expiry.

## Attribution and provenance

The top-ups and the Accessibility and Web security questions were written with AI assistance for DevQuiz, against the official docs and specs, and are all original: no question bank was adapted. A separate agent then fact-checked each file:

- ran every HTML, CSS, accessibility, network, performance and security claim in Chromium through Playwright, with real response headers from local servers on two origins and two sites (CORS preflights, cookies and `SameSite`, CSP, Trusted Types, SRI, the event loop, service workers, Web Vitals entries, focus order and accessible names)
- ran axe-core on test pages, and computed every contrast ratio with the WCAG formula
- ran every testing snippet with Vitest 5, Testing Library on React 19 and Playwright

A maintainer reviewed a sample. Baseline statuses come from MDN at the time of writing. MDN and the OWASP cheat sheets are CC BY-SA, so they supplied facts only.
