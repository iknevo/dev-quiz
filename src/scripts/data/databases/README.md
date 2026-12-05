# Databases track

Track `databases` · "Databases" · icon `database` · color `sw-7` · "SQL, PostgreSQL, MongoDB, Redis, data modeling, indexes and transactions."

**Pins:** standard SQL as PostgreSQL implements it, PostgreSQL 17+, MongoDB 8 (driver and `mongosh` syntax), and Redis 7+ core commands. Say which database a question is about whenever behavior differs (for example `LIMIT` vs. `FETCH FIRST`, or how `NULL`s sort).

## Sources

| Source                                                                                                      | License            | Use                                               |
| ----------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------- |
| [postgresql.org/docs](https://www.postgresql.org/docs/current/)                                             | PostgreSQL License | Source of truth and references                    |
| [mongodb.com/docs](https://www.mongodb.com/docs/manual/)                                                    | CC BY-NC-SA 3.0    | Facts and references only: write your own wording |
| [redis.io/docs](https://redis.io/docs/latest/), [sqlite.org](https://sqlite.org)                            | various            | Facts and references                              |
| [FAQGURU/FAQGURU](https://github.com/FAQGURU/FAQGURU) (sql, mongodb topics)                                 | MIT                | Adapt                                             |
| [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) (database sections) | CC BY 4.0          | Adapt                                             |
| [alexeygrigorev/data-science-interviews](https://github.com/alexeygrigorev/data-science-interviews) (SQL)   | CC BY 4.0          | Adapt                                             |

**Reference hosts:** `postgresql.org`, `mongodb.com`, `redis.io`, `sqlite.org`, `dev.mysql.com`, `use-the-index-luke.com`, `en.wikipedia.org` (theory such as normal forms and ACID only).

**Code:** `sql`; `js` for `mongosh` and driver code; `bash` for `redis-cli` sessions.

## Categories

### SQL fundamentals (`sql`) · icon `database` · color `sw-7`

"SELECT, filtering, joins, grouping, subqueries, NULLs and changing data."

- `select` (4): `SELECT`, aliases, `DISTINCT`, `ORDER BY`, `LIMIT`/`OFFSET`, logical order of evaluation.
- `filtering` (4): `WHERE`, `IN`, `BETWEEN`, `LIKE`, operator precedence with `AND`/`OR`.
- `nulls` (5): three-valued logic, `IS NULL`, `NULL` in `NOT IN`, `COALESCE`, `NULL`s in aggregates and `COUNT(*)` vs. `COUNT(col)`.
- `joins` (7): inner, left, right, full, cross, self joins, join conditions vs. `WHERE` filters on outer joins, row multiplication.
- `grouping` (6): `GROUP BY`, aggregates, `HAVING` vs. `WHERE`, grouping by non-selected columns.
- `subqueries` (5): scalar, correlated, `EXISTS` vs. `IN`, derived tables, CTEs (basic).
- `set-ops` (3): `UNION` vs. `UNION ALL`, `INTERSECT`, `EXCEPT`.
- `dml` (4): `INSERT`, `UPDATE` with joins, `DELETE` vs. `TRUNCATE`, `RETURNING`, upserts with `ON CONFLICT`.
- `ddl` (2): `CREATE TABLE`, constraints (`PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `CHECK`, `NOT NULL`), `ALTER TABLE`.

### PostgreSQL (`postgresql`) · icon `database` · color `sw-9`

"Types, JSONB, indexes, MVCC, query plans, extensions and operations."

- `types` (5): `text` vs. `varchar`, `numeric` vs. floats, `timestamptz` vs. `timestamp`, `uuid`, arrays, enums, identity columns vs. `serial`.
- `jsonb` (5): `json` vs. `jsonb`, operators (`->`, `->>`, `@>`), GIN indexes on JSONB.
- `indexes` (6): B-tree, GIN, GiST, BRIN, partial and expression indexes, `CREATE INDEX CONCURRENTLY`.
- `mvcc` (6): row versions, `VACUUM` and autovacuum, bloat, transaction ID wraparound (concept).
- `explain` (5): `EXPLAIN` vs. `EXPLAIN ANALYZE`, seq scan vs. index scan vs. bitmap scan, statistics and `ANALYZE`.
- `features` (5): CTEs (materialization), window functions, `LATERAL`, generated columns, full-text search (`tsvector`).
- `security` (3): roles, `GRANT`, row-level security.
- `operations` (5): connection limits and pooling (PgBouncer), replication (streaming vs. logical), backups (`pg_dump` vs. PITR), extensions.

### MongoDB (`mongodb`) · icon `database` · color `sw-6`

"Documents, CRUD, queries, the aggregation pipeline, indexes, schema design and replica sets."

- `documents` (4): BSON, `_id` and ObjectId, the 16 MB document limit, collections and databases.
- `crud` (6): `insertOne`/`Many`, `find` and projections, `updateOne` with `$set`/`$inc`/`$push`/`$addToSet`, `upsert`, `replaceOne` vs. `updateOne`.
- `queries` (5): comparison and logical operators, querying arrays (`$elemMatch`), dot notation for embedded fields, `null` vs. missing fields.
- `aggregation` (8): `$match`, `$group`, `$project`, `$lookup`, `$unwind`, `$sort`/`$limit`, `$facet`, pipeline order and performance.
- `indexes` (6): single-field and compound indexes, the ESR rule, multikey indexes, TTL and unique indexes, partial indexes, `explain()`.
- `schema-design` (6): embedding vs. referencing, one-to-many patterns, unbounded arrays, schema validation (`$jsonSchema`).
- `replication` (3): replica sets, primary and secondaries, elections, read preference, write concern.
- `transactions` (2): multi-document transactions (they need a replica set), when to avoid them.

### Redis (`redis`) · icon `zap` · color `sw-2`

"Data types, expiry, persistence, pub/sub and streams, and Redis patterns."

- `data-types` (8): strings, lists, sets, sorted sets, hashes, bitmaps, HyperLogLog; picking the right one.
- `expiry` (5): `EXPIRE`/`TTL`, `SET ... EX NX`, lazy and active expiration, eviction policies (`maxmemory-policy`).
- `atomicity` (5): single-threaded command execution, `INCR`, `MULTI`/`EXEC`, `WATCH`, Lua scripts.
- `persistence` (4): RDB snapshots vs. AOF, durability trade-offs.
- `patterns` (8): caching, rate limiting (fixed and sliding windows), leaderboards with sorted sets, distributed locks (and their caveats), sessions.
- `messaging` (5): pub/sub (fire and forget) vs. streams (consumer groups, acknowledgements).
- `scaling` (5): replication, Sentinel, Redis Cluster hash slots, big keys and hot keys, `KEYS` vs. `SCAN`.

### Data modeling (`data-modeling`) · icon `grid` · color `sw-10`

"Entities and relationships, keys, normalization, denormalization and document schema design."

- `relationships` (6): one-to-one, one-to-many, many-to-many with junction tables, cardinality.
- `keys` (5): primary keys, natural vs. surrogate keys, UUID vs. serial, composite keys, foreign keys and `ON DELETE`.
- `normalization` (8): anomalies, 1NF, 2NF, 3NF, BCNF, functional dependencies (with small tables to judge).
- `denormalization` (5): when and why, read vs. write trade-offs, materialized views.
- `document-modeling` (6): modeling for access patterns, embedding vs. references, the extended reference and bucket patterns.
- `sql-vs-nosql` (5): relational vs. document vs. key-value vs. wide-column vs. graph, picking a store.
- `evolution` (5): migrations, backwards-compatible schema changes (expand and contract), soft deletes, auditing.

### Indexes & transactions (`indexes-transactions`) · icon `lightbulb` · color `sw-4`

"How indexes work, query plans, ACID, isolation levels, anomalies and locking."

- `index-internals` (6): B-tree structure, why index lookups are logarithmic, hash indexes, the cost of writes.
- `index-design` (7): composite index column order, leftmost prefix, covering indexes, selectivity, when an index isn't used (functions, leading wildcards, type casts).
- `query-plans` (4): reading plans, cardinality estimates, full scans that are actually faster.
- `acid` (5): atomicity, consistency, isolation, durability, write-ahead logging.
- `isolation` (8): read uncommitted, read committed, repeatable read, serializable; dirty reads, non-repeatable reads, phantoms, write skew, lost updates.
- `locking` (6): row vs. table locks, `SELECT ... FOR UPDATE`, deadlocks, optimistic vs. pessimistic concurrency control.
- `distributed` (4): two-phase commit, sagas, idempotency.

## Attribution and provenance

The questions were written with AI assistance for DevQuiz, against the official docs, and are all original: no question bank was adapted. A separate agent then fact-checked each file:

- ran every query, isolation anomaly, lock wait, deadlock and `EXPLAIN` plan against PostgreSQL 18 (keeping only answers that also hold on 17), with two concurrent sessions for the concurrency questions
- ran every MongoDB snippet, `explain()` plan, index and `$jsonSchema` check against a MongoDB 8.2 replica set, and every `redis-cli` session against Redis 7.4
- re-derived each normal-form verdict from its functional dependencies

A maintainer reviewed a sample. PostgreSQL links point at the version 17 docs and MongoDB links at the 8.0 docs, because the unversioned pages already serve newer releases. The MongoDB docs are CC BY-NC-SA, so they supplied facts only.
