---
title: REFRESH STORED COLUMN
sidebar_position: 3
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Databend automatically materializes `STORED` computed columns for newly written data. Use `REFRESH STORED COLUMN` after an instant [`ALTER TABLE ... ADD COLUMN ... STORED`](alter-stored-column.md) to incrementally backfill historical Parquet Fuse blocks into sidecar column-group files (`_cg/`) with paired Bloom indexes—**without rewriting base Parquet files**.

## Syntax

```sql
REFRESH STORED { COLUMN | COLUMNS } [ <col1> [ , <col2> ... ] ]
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ WHERE <expr> ]
[ LIMIT <n> ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `<col1>, <col2>, ...` | Optional list of `STORED` computed columns to refresh. Omit to refresh all unmaterialized `STORED` columns on the table in one pass. |
| `WHERE <expr>` | Optional filter to prioritize specific partitions or hot windows (for example, `WHERE event_date >= '2026-01-01'`), or target metadata paths via `WHERE segment_location = '<path>'` / `WHERE block_location = '<path>'` (when no table column shares that name). |
| `LIMIT <n>` | Optional maximum number of unmaterialized **blocks** to backfill in this run. Omit to process all matching blocks. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Already-materialized blocks are skipped; returns `0` once backfill is complete. |

:::note
- Supported on Parquet Fuse tables (row-oriented segments). Appends sidecars without emitting duplicate rows to `CHANGE_TRACKING` streams, and coalesces secondary groups so each block keeps at most `4` files (folded back into single Parquet files on later `RECLUSTER` or `COMPACT`).
- Once all blocks of a `STORED` column are materialized, [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite) activates automatically for queries matching its expression.
:::

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes `STORED` computed columns on the table. |

## Examples

### Hot-First & Batched Backfill

```sql
-- Instant metadata-only column addition
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 1) Materialize recent hot data first
REFRESH STORED COLUMN user_tier ON events WHERE event_date >= '2026-01-01';

-- 2) Backfill older blocks in bounded batches until refreshed_blocks returns 0
REFRESH STORED COLUMN user_tier ON events LIMIT 1000;
```

### Multi-Column Single-Pass Refresh

```sql
ALTER TABLE orders ADD COLUMN store_id VARCHAR AS (item['STORE_ID']::VARCHAR) STORED;
ALTER TABLE orders ADD COLUMN gmv DECIMAL(18, 2) AS (price * quantity) STORED;

-- Evaluates and writes both columns into one sidecar group per historical block
REFRESH STORED COLUMNS store_id, gmv ON orders;
```
