---
title: ALTER STORED COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Adds, converts, or drops a `STORED` computed column on an existing table.

On default Parquet Fuse tables (row-oriented segments), adding a `STORED` column is an **instant, metadata-only (`0`-IO)** operation—queries work immediately via read-time expression fallback on historical blocks, new writes materialize the column directly, and [`REFRESH STORED COLUMN`](refresh-stored-column.md) backfills historical blocks incrementally into sidecar files without rewriting base Parquet files.

## Syntax

```sql
-- Add a STORED computed column (0-IO metadata DDL on Parquet Fuse tables)
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  ADD [ COLUMN ] <col_name> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED [ FIRST | AFTER <existing_col> ]

-- Convert a fully materialized STORED column into a regular writable column
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  MODIFY [ COLUMN ] <col_name> DROP STORED

-- Drop a STORED column
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  DROP [ COLUMN ] <col_name>
```

## Behavior & Preconditions

| Operation | Behavior & Preconditions |
|-----------|--------------------------|
| `ADD COLUMN ... STORED` | Instant metadata DDL on Parquet Fuse tables (non-Parquet or `column_oriented` tables rewrite existing data). Unmaterialized blocks evaluate `<expr>` on read; new `INSERT`, `UPDATE`, and `MERGE` blocks materialize the column directly. |
| [`REFRESH STORED COLUMN`](refresh-stored-column.md) | Incrementally backfills unmaterialized blocks (`WHERE` and `LIMIT` supported). Once all blocks are materialized, [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite) activates automatically. |
| `MODIFY COLUMN ... DROP STORED` | Metadata-only conversion to a regular writable column. Requires all blocks of `<col_name>` to be materialized (`REFRESH STORED COLUMN` first) and `CHANGE_TRACKING = false`. |
| Secondary indexes & `column_oriented` | Running `REFRESH <TYPE> INDEX` on a `STORED` column requires `REFRESH STORED COLUMN` first; enabling `segment_format = 'column_oriented'` requires full materialization followed by `OPTIMIZE TABLE ... COMPACT`. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Adds, modifies, or drops `STORED` computed columns on the table. |

## Examples

```sql
-- 1. Add a STORED column instantly (0-IO metadata operation; immediately queryable)
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 2. Backfill historical blocks incrementally without rewriting base Parquet files
REFRESH STORED COLUMN user_tier ON events;

-- 3. Optional: convert to a regular writable column once all blocks are materialized
ALTER TABLE events MODIFY COLUMN user_tier DROP STORED;
```
