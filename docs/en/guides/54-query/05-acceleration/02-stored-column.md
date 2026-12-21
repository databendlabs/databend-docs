---
title: Stored Column
sidebar_label: Stored Column
sidebar_position: 4
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

`STORED` computed columns materialize hot `VARIANT` fields or deterministic scalar expressions into typed columnar storage—enabling millisecond `0`-IO column addition on live tables, online sidecar backfill, secondary indexing, and transparent speedup for existing SQL queries.

## When to Use

- **Heavy `VARIANT` scans flagged in `EXPLAIN ANALYZE`**: Queries where `TableScan` reports high `variant bytes read` (`>= 50% of scan read; consider VIRTUAL or STORED columns`) because a few hot JSON fields are read repeatedly from wide `VARIANT` payloads.
- **Accelerate existing BI and application queries without changing SQL**: Dashboards or services running expressions like `payload['user_tier']::VARCHAR = 'enterprise'` or `price * qty` that you want to accelerate transparently via expression rewrite.
- **Index or cluster on derived values**: Extracted JSON attributes or scalar expressions (`LOWER(email)`, arithmetic metrics, `ARRAY` lambdas) that need strict types, Bloom/Zone Map pruning, `CLUSTER BY`, or secondary indexes (`INVERTED`, `NGRAM`).

## Quick Start

```sql
-- 1. Diagnose a slow VARIANT query with EXPLAIN ANALYZE
EXPLAIN ANALYZE
SELECT
  TRY_CAST(payload['region']::VARCHAR AS VARCHAR) AS region,
  count(*) AS orders,
  sum(TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR) = 'enterprise'
GROUP BY region;
-- TableScan reports:
-- variant bytes read: 17.95 GiB (97.6% of scan read; consider VIRTUAL or STORED columns)

-- 2. Add typed STORED columns online in milliseconds (0-IO metadata DDL)
ALTER TABLE events ADD COLUMN region VARCHAR
  AS (TRY_CAST(payload['region']::VARCHAR AS VARCHAR)) STORED;
ALTER TABLE events ADD COLUMN user_tier VARCHAR
  AS (TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR)) STORED;
ALTER TABLE events ADD COLUMN line_amount DECIMAL(18, 2)
  AS (TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) STORED;

-- 3. Backfill recent hot partitions first, then older blocks in batches until 0
REFRESH STORED COLUMNS region, user_tier, line_amount ON events WHERE event_date >= '2026-01-01';
REFRESH STORED COLUMNS region, user_tier, line_amount ON events LIMIT 1000;

-- 4. Run the original SQL unchanged—expressions route to STORED columns and skip `payload`
EXPLAIN
SELECT
  TRY_CAST(payload['region']::VARCHAR AS VARCHAR) AS region,
  count(*) AS orders,
  sum(TRY_CAST(payload['price']::VARCHAR AS DECIMAL(18, 2)) * TRY_CAST(payload['qty']::VARCHAR AS BIGINT)) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND TRY_CAST(payload['user_tier']::VARCHAR AS VARCHAR) = 'enterprise'
GROUP BY region;
```

```text
└── TableScan
    ├── table: default.default.events
    ├── output columns: [event_date (#1), region (#3), line_amount (#5)]
    ├── pruning stats: [segments: <range pruning: 48 to 6>, blocks: <range pruning: 620 to 74, bloom pruning: 74 to 9>]
    ├── push downs: [filters: [events.event_date (#1) >= '2026-01-01', events.user_tier (#4) = 'enterprise'], limit: NONE]
    └── stored columns: [line_amount, region, user_tier]
```

## Indexing & Column Lifecycle

- **Stored Column vs. Virtual Column**: Use zero-DDL [Virtual Columns](./01-virtual-column.md#virtual-column-vs-stored-computed-column) for ad-hoc exploration over rapidly evolving JSON schemas; use `STORED` columns for stable hot filter/join/aggregation keys, composite expressions, and secondary indexing.
- **Build secondary indexes**: Once historical blocks are refreshed, attach [Full-Text](./03-fulltext-index.md) or [Ngram](./ngram-index.md) indexes directly to a `STORED` column (for example, `CREATE INVERTED INDEX idx_tier ON events(user_tier)`).
- **Promote to a writable column**: Run `ALTER TABLE events MODIFY COLUMN user_tier DROP STORED` (when `CHANGE_TRACKING = false`) to convert a fully materialized `STORED` column into a standard writable column in place.

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | Define `STORED` columns on a new table and enable transparent expression rewrite |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | Add (`0`-IO metadata DDL), convert (`DROP STORED`), or drop a `STORED` column |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | Backfill historical blocks online (`WHERE` hot-first and `LIMIT` batching supported) |
