---
title: Stored Column
sidebar_label: Stored Column
sidebar_position: 4
---

import EEFeature from '@site/src/components/EEFeature';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<EEFeature featureName='COMPUTED COLUMN'/>

`STORED` computed columns materialize hot `VARIANT` fields or deterministic scalar expressions into typed columns on write—cutting scan I/O, enabling targeted secondary indexes, and accelerating existing SQL transparently.

## When to Use

- **Heavy `VARIANT` scans**: `EXPLAIN ANALYZE` flags `variant bytes read >= 50%` on queries reading a few hot JSON paths.
- **Zero-change SQL speedup**: Route existing expressions (`payload['user_tier']::VARCHAR`, `price * qty`) to typed columns automatically.
- **Full-text search on a JSON field**: Extract only the searchable text field into a `STRING` `STORED` column and attach an `INVERTED INDEX`, instead of indexing the entire wide `VARIANT` column.

## 1. Accelerate `VARIANT` & Expression Queries

```sql
-- 1. Diagnose a slow VARIANT scan
-- EXPLAIN ANALYZE reports: variant bytes read: 17.95 GiB (97.6% of scan read; consider VIRTUAL or STORED columns)
EXPLAIN ANALYZE
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;

-- 2. Add STORED columns online (0-IO metadata DDL; new writes materialize automatically)
ALTER TABLE events ADD COLUMN event_region VARCHAR        AS (payload['region']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN user_tier    VARCHAR        AS (payload['user_tier']::VARCHAR) STORED;
ALTER TABLE events ADD COLUMN amount       DECIMAL(18, 2) AS (TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) STORED;

-- 3. Backfill historical blocks once (hot partitions first, then batch until 0)
REFRESH STORED COLUMNS event_region, user_tier, amount ON events WHERE event_date >= '2026-01-01';
REFRESH STORED COLUMNS event_region, user_tier, amount ON events LIMIT 1000;

-- 4. Re-run the original SQL unchanged—EXPLAIN shows `stored columns` and skips `payload`
EXPLAIN
SELECT
  payload['region']::VARCHAR AS region,
  SUM(TRY_CAST(payload['amount']::VARCHAR AS DECIMAL(18, 2))) AS revenue
FROM events
WHERE event_date >= '2026-01-01'
  AND payload['user_tier']::VARCHAR = 'enterprise'
GROUP BY region;
```

```text
└── TableScan
    ├── output columns: [event_region (#2), amount (#4)]
    ├── pruning stats: [segments: <range pruning: 48 to 6>, blocks: <range pruning: 620 to 74, bloom pruning: 74 to 9>]
    ├── push downs: [filters: [events.event_date (#0) >= '2026-01-01' and events.user_tier (#3) = 'enterprise']]
    └── stored columns: [amount, event_region, user_tier]
```

## 2. Full-Text Index on a `STORED` Column

Extract a single text field from a wide `VARIANT` column into a `STRING` `STORED` column, then attach an [`INVERTED INDEX`](./03-fulltext-index.md) to that column only.

<Tabs>
<TabItem value="new-table" label="New Table" default>

```sql
-- 1. Create a table with a STORED text column and a full-text index
CREATE TABLE products (
  id      BIGINT  NOT NULL,
  payload VARIANT NOT NULL,
  title   STRING  AS (payload['title']::STRING) STORED
);

CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. New writes materialize `title` and build the index automatically (no REFRESH needed)
INSERT INTO products (id, payload) VALUES
  (1001, PARSE_JSON('{"title": "Wireless Noise Cancelling Headphones", "brand": "Acme"}')),
  (1002, PARSE_JSON('{"title": "USB-C Mechanical Keyboard", "brand": "Acme"}')),
  (1003, PARSE_JSON('{"title": "Noise Cancelling Earbuds Pro", "brand": "Beta"}'));

-- 3. Search via the original JSON expression or the STORED column with BM25 SCORE()
-- MATCH(payload['title']::STRING, ...) routes to `idx_products_title` and skips scanning `payload`
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;

SELECT id, title
FROM products
WHERE QUERY('title:(+Noise -Earbuds)');
```

</TabItem>
<TabItem value="existing-table" label="Existing Table">

```sql
-- 1. Add the STORED column (0-IO metadata DDL) and create the full-text index
ALTER TABLE products ADD COLUMN title STRING AS (payload['title']::STRING) STORED;
CREATE INVERTED INDEX idx_products_title ON products(title);

-- 2. Backfill historical blocks once (refresh STORED column first, then the index)
REFRESH STORED COLUMN title ON products;
REFRESH INVERTED INDEX idx_products_title ON products;

-- 3. Future writes materialize and index automatically; existing MATCH(<expr>, ...) SQL needs no change
SELECT id, SCORE() AS score
FROM products
WHERE MATCH(payload['title']::STRING, 'Noise Cancelling')
ORDER BY score DESC;
```

</TabItem>
</Tabs>

:::tip
`MATCH(payload['title']::STRING, ...)` transparently rewrites to the indexed `STORED` column (`title`) and skips reading `payload` (calling `MATCH(title, ...)` directly works identically). `QUERY('title:...')` parses a query-syntax string, so reference the `STORED` column name `title` inside `QUERY`. On existing tables, always run `REFRESH STORED COLUMN` before `REFRESH INVERTED INDEX`.
:::

## Key Notes

- **No recurring refresh**: `INSERT`, `COPY INTO`, `MERGE`, and `UPDATE` materialize `STORED` columns and sync indexes on write; `REFRESH` is only needed once for historical blocks after `ALTER TABLE ADD COLUMN`.
- **Stored vs. Virtual**: Use [Virtual Columns](./01-virtual-column.md#virtual-column-vs-stored-computed-column) for evolving ad-hoc JSON schemas; use `STORED` columns for stable hot filters, expressions, and secondary indexes ([Full-Text](./03-fulltext-index.md), [Ngram](./ngram-index.md)).
- **Migrate from Virtual Columns**: After disabling automatic virtual columns (`ALTER TABLE <table> SET OPTIONS (enable_virtual_column = false)`) and backfilling `STORED` columns, run [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) to detach historical `_vb_v2` sidecars in metadata without rewriting base Parquet files.
- **Convert to writable**: Run `ALTER TABLE <table> MODIFY COLUMN <col> DROP STORED` (after full refresh, when `CHANGE_TRACKING = false`) to convert a `STORED` column into a standard writable column in place.

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) | Define `STORED` columns on a new table |
| [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) | Add (`0`-IO), convert (`DROP STORED`), or drop a `STORED` column |
| [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) | Backfill historical blocks online (`WHERE` and `LIMIT` supported) |
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | Create a full-text index on a `STRING` or `VARIANT` `STORED` column |
