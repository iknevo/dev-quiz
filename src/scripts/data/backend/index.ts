/** The Backend track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import apiDesign from "./api-design.json";
import authSecurity from "./auth-security.json";
import caching from "./caching.json";
import expressNestjs from "./express-nestjs.json";
import nodejs from "./nodejs.json";
import systemDesign from "./system-design.json";

export const backend = definePack({
  track: {
    name: "Backend",
    slug: "backend",
    description:
      "Node.js, frameworks, API design, auth and security, caching and messaging, and system design.",
    icon: "cpu",
    color: "sw-6",
    isPublished: true,
  },
  categories: [
    {
      name: "Node.js",
      slug: "nodejs",
      description: "The event loop, async patterns, modules, streams, buffers and the runtime.",
      icon: "code",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Express & NestJS",
      slug: "express-nestjs",
      description:
        "Middleware, routing, error handling, NestJS modules, providers, pipes and guards.",
      icon: "box",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "API design",
      slug: "api-design",
      description: "REST, HTTP semantics, status codes, versioning, pagination and GraphQL.",
      icon: "grid",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "Auth & security",
      slug: "auth-security",
      description:
        "Sessions, tokens, OAuth and OIDC, passwords, and the OWASP Top 10 on the server.",
      icon: "shield",
      color: "sw-2",
      isPublished: true,
    },
    {
      name: "Caching & messaging",
      slug: "caching",
      description:
        "Cache strategies, invalidation, HTTP and CDN caching, queues, pub/sub and event streams.",
      icon: "zap",
      color: "sw-5",
      isPublished: true,
    },
    {
      name: "System design",
      slug: "system-design",
      description:
        "Scalability, load balancing, databases at scale, consistency, availability and trade-offs.",
      icon: "cloud",
      color: "sw-10",
      isPublished: true,
    },
  ],
  files: [
    { name: "backend/nodejs", data: nodejs },
    { name: "backend/express-nestjs", data: expressNestjs },
    { name: "backend/api-design", data: apiDesign },
    { name: "backend/auth-security", data: authSecurity },
    { name: "backend/caching", data: caching },
    { name: "backend/system-design", data: systemDesign },
  ],
  tags: {
    nodejs: [
      "event-loop",
      "async",
      "modules",
      "streams",
      "buffers",
      "concurrency",
      "runtime",
      "errors",
    ],
    "express-nestjs": [
      "middleware",
      "routing",
      "errors",
      "security",
      "nest-modules",
      "nest-pipeline",
      "validation",
      "testing",
    ],
    "api-design": [
      "rest",
      "http-semantics",
      "status-codes",
      "pagination",
      "versioning",
      "errors",
      "graphql",
      "contracts",
    ],
    "auth-security": [
      "authn-authz",
      "sessions",
      "jwt",
      "oauth",
      "passwords",
      "injection",
      "owasp",
      "secrets",
    ],
    caching: [
      "strategies",
      "invalidation",
      "http-caching",
      "redis-cache",
      "queues",
      "pubsub",
      "streaming",
      "background-jobs",
    ],
    "system-design": [
      "scalability",
      "load-balancing",
      "databases",
      "consistency",
      "availability",
      "resilience",
      "architecture",
      "estimation",
    ],
  },
  referenceHosts: [
    "nodejs.org",
    "expressjs.com",
    "docs.nestjs.com",
    "graphql.org",
    "cheatsheetseries.owasp.org",
    "owasp.org",
    "rfc-editor.org",
    "datatracker.ietf.org",
    "developer.mozilla.org",
    "redis.io",
    "oauth.net",
    "openid.net",
    "martinfowler.com",
    "kafka.apache.org",
    "github.com",
  ],
});
