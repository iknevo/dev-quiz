/** The Databases track. Sources, pins and syllabus: README.md. */
import { definePack } from "../pack";

import dataModeling from "./data-modeling.json";
import indexesTransactions from "./indexes-transactions.json";
import mongodb from "./mongodb.json";
import postgresql from "./postgresql.json";
import redis from "./redis.json";
import sql from "./sql.json";

export const databases = definePack({
  track: {
    name: "Databases",
    slug: "databases",
    description: "SQL, PostgreSQL, MongoDB, Redis, data modeling, indexes and transactions.",
    icon: "database",
    color: "sw-7",
    isPublished: true,
  },
  categories: [
    {
      name: "SQL fundamentals",
      slug: "sql",
      description: "SELECT, filtering, joins, grouping, subqueries, NULLs and changing data.",
      icon: "database",
      color: "sw-7",
      isPublished: true,
    },
    {
      name: "PostgreSQL",
      slug: "postgresql",
      description: "Types, JSONB, indexes, MVCC, query plans, extensions and operations.",
      icon: "database",
      color: "sw-9",
      isPublished: true,
    },
    {
      name: "MongoDB",
      slug: "mongodb",
      description:
        "Documents, CRUD, queries, the aggregation pipeline, indexes, schema design and replica sets.",
      icon: "database",
      color: "sw-6",
      isPublished: true,
    },
    {
      name: "Redis",
      slug: "redis",
      description: "Data types, expiry, persistence, pub/sub and streams, and Redis patterns.",
      icon: "zap",
      color: "sw-2",
      isPublished: true,
    },
    {
      name: "Data modeling",
      slug: "data-modeling",
      description:
        "Entities and relationships, keys, normalization, denormalization and document schema design.",
      icon: "grid",
      color: "sw-10",
      isPublished: true,
    },
    {
      name: "Indexes & transactions",
      slug: "indexes-transactions",
      description: "How indexes work, query plans, ACID, isolation levels, anomalies and locking.",
      icon: "lightbulb",
      color: "sw-4",
      isPublished: true,
    },
  ],
  files: [
    { name: "databases/sql", data: sql },
    { name: "databases/postgresql", data: postgresql },
    { name: "databases/mongodb", data: mongodb },
    { name: "databases/redis", data: redis },
    { name: "databases/data-modeling", data: dataModeling },
    { name: "databases/indexes-transactions", data: indexesTransactions },
  ],
  tags: {
    sql: [
      "select",
      "filtering",
      "nulls",
      "joins",
      "grouping",
      "subqueries",
      "set-ops",
      "dml",
      "ddl",
    ],
    postgresql: [
      "types",
      "jsonb",
      "indexes",
      "mvcc",
      "explain",
      "features",
      "security",
      "operations",
    ],
    mongodb: [
      "documents",
      "crud",
      "queries",
      "aggregation",
      "indexes",
      "schema-design",
      "replication",
      "transactions",
    ],
    redis: ["data-types", "expiry", "atomicity", "persistence", "patterns", "messaging", "scaling"],
    "data-modeling": [
      "relationships",
      "keys",
      "normalization",
      "denormalization",
      "document-modeling",
      "sql-vs-nosql",
      "evolution",
    ],
    "indexes-transactions": [
      "index-internals",
      "index-design",
      "query-plans",
      "acid",
      "isolation",
      "locking",
      "distributed",
    ],
  },
  referenceHosts: [
    "postgresql.org",
    "mongodb.com",
    "redis.io",
    "sqlite.org",
    "dev.mysql.com",
    "use-the-index-luke.com",
    "en.wikipedia.org",
  ],
});
