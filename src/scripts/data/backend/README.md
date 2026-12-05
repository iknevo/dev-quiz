# Backend track

Track `backend` · "Backend" · icon `cpu` · color `sw-6` · "Node.js, frameworks, API design, auth and security, caching and messaging, and system design."

**Pins:** Node.js 24 LTS (only use features that are stable in 22+), Express 5, NestJS 11, GraphQL (spec as on graphql.org), HTTP semantics per RFC 9110, OAuth 2.0 and OIDC (with the OAuth 2.1 and current BCP guidance: PKCE everywhere, no implicit flow), and the current OWASP Top 10.

## Sources

| Source                                                                                                                       | License      | Use                                    |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------------- |
| [nodejs.org](https://nodejs.org/docs/latest/api/)                                                                            | MIT          | Source of truth and references         |
| [expressjs.com](https://expressjs.com), [docs.nestjs.com](https://docs.nestjs.com), [graphql.org](https://graphql.org)       | various      | Facts and references                   |
| [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org), [owasp.org](https://owasp.org)                               | CC BY-SA 4.0 | Facts and references (own wording)     |
| RFC 9110 and other RFCs ([rfc-editor.org](https://www.rfc-editor.org), [datatracker.ietf.org](https://datatracker.ietf.org)) | IETF Trust   | Facts and references                   |
| [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer)                                      | CC BY 4.0    | Adapt (system design, caching, queues) |
| [FAQGURU/FAQGURU](https://github.com/FAQGURU/FAQGURU) (nodejs, graphql topics)                                               | MIT          | Adapt                                  |
| [Gauthamjm007/Backend-NodeJS-Golang-Interview_QA](https://github.com/Gauthamjm007/Backend-NodeJS-Golang-Interview_QA)        | MIT          | Adapt                                  |

**Reference hosts:** `nodejs.org`, `expressjs.com`, `docs.nestjs.com`, `graphql.org`, `cheatsheetseries.owasp.org`, `owasp.org`, `rfc-editor.org`, `datatracker.ietf.org`, `developer.mozilla.org`, `redis.io`, `oauth.net`, `openid.net`, `martinfowler.com`, `kafka.apache.org` (the Kafka concepts in `streaming`), `github.com` (the system-design-primer repo only).

**Code:** `js`/`ts` for Node and frameworks, `graphql`, `json`, `bash` for HTTP exchanges and curl.

## Categories

### Node.js (`nodejs`) · icon `code` · color `sw-6`

"The event loop, async patterns, modules, streams, buffers and the runtime."

- `event-loop` (7): phases, `process.nextTick` vs. microtasks vs. `setImmediate` vs. timers, blocking the loop.
- `async` (5): callbacks, promises, `async`/`await`, error-first callbacks, `Promise.all` vs. `allSettled`, unhandled rejections.
- `modules` (5): CommonJS vs. ES modules, `"type": "module"`, `require` vs. `import`, `import.meta`, interop.
- `streams` (6): readable, writable, transform, backpressure, `pipeline`, object mode.
- `buffers` (3): `Buffer`, encodings, binary data.
- `concurrency` (5): `worker_threads` vs. `child_process` vs. `cluster`, the libuv thread pool.
- `runtime` (5): `process` (env, exit codes, signals), graceful shutdown, `fs/promises`, `node:` prefix, built-in test runner, `--watch`.
- `errors` (4): operational vs. programmer errors, `EventEmitter` `error` events, crashing vs. recovering.

### Express & NestJS (`express-nestjs`) · icon `box` · color `sw-7`

"Middleware, routing, error handling, NestJS modules, providers, pipes and guards."

- `middleware` (7): the `(req, res, next)` chain, order matters, `next()` vs. responding, built-in `express.json`.
- `routing` (5): `Router`, route params, query strings, Express 5 path syntax changes.
- `errors` (5): error-handling middleware (4 arguments), async errors in Express 5, 404 handlers.
- `security` (3): `helmet`, CORS middleware, rate limiting, trusting proxies.
- `nest-modules` (5): modules, controllers, providers, dependency injection, scopes.
- `nest-pipeline` (8): the request lifecycle: middleware, guards, interceptors, pipes, exception filters, and their order.
- `validation` (4): DTOs, `ValidationPipe`, class-validator, whitelisting.
- `testing` (3): supertest, Nest testing modules, overriding providers.

### API design (`api-design`) · icon `grid` · color `sw-9`

"REST, HTTP semantics, status codes, versioning, pagination and GraphQL."

- `rest` (6): resources, URIs, methods, statelessness, HATEOAS (briefly), REST vs. RPC.
- `http-semantics` (6): safe and idempotent methods, `PUT` vs. `PATCH`, `POST` for creation, idempotency keys.
- `status-codes` (6): 200/201/204, 301/302/304/307/308, 400/401/403/404/409/422/429, 500/502/503.
- `pagination` (4): offset vs. cursor pagination, filtering, sorting.
- `versioning` (3): URL vs. header versioning, backwards-compatible changes.
- `errors` (3): consistent error bodies, RFC 9457 problem details.
- `graphql` (8): schema, queries, mutations, resolvers, the N+1 problem and DataLoader, over- and under-fetching, subscriptions.
- `contracts` (4): OpenAPI, schema validation, webhooks, gRPC vs. REST.

### Auth & security (`auth-security`) · icon `shield` · color `sw-2`

"Sessions, tokens, OAuth and OIDC, passwords, and the OWASP Top 10 on the server."

- `authn-authz` (4): authentication vs. authorization, RBAC vs. ABAC, least privilege.
- `sessions` (5): server-side sessions, cookie flags (`HttpOnly`, `Secure`, `SameSite`), session fixation, logout.
- `jwt` (6): structure, signing vs. encryption, what not to put in a JWT, expiry and revocation, `alg` pitfalls, storage trade-offs.
- `oauth` (7): OAuth 2.0 roles, the authorization code flow with PKCE, scopes, access vs. refresh tokens, OIDC ID tokens.
- `passwords` (5): hashing vs. encryption, salts, bcrypt/scrypt/Argon2, never fast hashes, MFA.
- `injection` (5): SQL and NoSQL injection, parameterized queries, command injection, SSRF.
- `owasp` (5): broken access control, IDOR, security misconfiguration, rate limiting, logging failures.
- `secrets` (3): environment variables vs. secret managers, rotating keys, not logging secrets.

### Caching & messaging (`caching`) · icon `zap` · color `sw-5`

"Cache strategies, invalidation, HTTP and CDN caching, queues, pub/sub and event streams."

- `strategies` (7): cache-aside, read-through, write-through, write-behind, TTLs.
- `invalidation` (5): stale data, invalidation strategies, cache stampede, thundering herd, jitter.
- `http-caching` (5): `Cache-Control` on APIs, ETags and conditional requests, CDN caching, `Vary`.
- `redis-cache` (4): Redis as a cache, eviction policies (LRU, LFU), key design.
- `queues` (7): why queues, producers and consumers, at-least-once delivery, idempotent consumers, dead-letter queues, retries with backoff.
- `pubsub` (4): pub/sub vs. queues, fan-out, Redis pub/sub vs. streams.
- `streaming` (5): Kafka concepts (topics, partitions, consumer groups, offsets, ordering).
- `background-jobs` (3): job schedulers, cron, outbox pattern.

### System design (`system-design`) · icon `cloud` · color `sw-10`

"Scalability, load balancing, databases at scale, consistency, availability and trade-offs."

- `scalability` (5): vertical vs. horizontal scaling, stateless services, latency vs. throughput.
- `load-balancing` (5): L4 vs. L7, algorithms, health checks, sticky sessions, reverse proxies.
- `databases` (6): replication (leader-follower, multi-leader), sharding, partition keys, read replicas, denormalization.
- `consistency` (6): CAP theorem, eventual vs. strong consistency, PACELC, consensus (briefly).
- `availability` (5): redundancy, failover, SLAs/SLOs, nines of availability, single points of failure.
- `resilience` (5): timeouts, retries, circuit breakers, bulkheads, rate limiting, backpressure.
- `architecture` (5): monolith vs. microservices, service discovery, API gateways, event-driven design.
- `estimation` (3): back-of-the-envelope estimates, latency numbers.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs and RFCs. A separate agent then fact-checked each file:

- ran every Node snippet on Node.js 24 (repeating event-loop orderings until they were deterministic), and every Express 5 and NestJS 11 example with supertest or curl against a real server
- captured every HTTP exchange from a live server, and ran the GraphQL and DataLoader examples with `graphql` and `dataloader`
- ran the JWT, session, password-hashing and injection claims against `jose`, `jsonwebtoken`, `express-session`, `bcrypt`, `argon2` and MongoDB, and the cache and pub/sub claims against Redis 7.4
- recomputed every system-design number (availability, estimates, quorums, consistent hashing)

A maintainer reviewed a sample. docs.nestjs.com answers any path with a page, so its links were checked against the docs source as well as the link checker. OWASP and the MongoDB docs supplied facts only.

Some questions were adapted from **[donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer)** (CC BY 4.0, © 2017 Donne Martin), rewritten as multiple choice with new options, explanations and references:

- `system-design.json`: performance vs. scalability, latency vs. throughput, CAP theorem, consistency patterns, active-passive failover, availability in numbers (in sequence vs. in parallel), layer 4 and layer 7 load balancing, load balancer vs. reverse proxy, the disadvantages of horizontal scaling, master-slave and master-master replication, federation, sharding, back pressure, service discovery, latency numbers, and the method of the Pastebin solution's usage estimate
- `caching.json`: cache-aside, write-through, write-behind, refresh-ahead, caching at the query vs. object level, and message queues
