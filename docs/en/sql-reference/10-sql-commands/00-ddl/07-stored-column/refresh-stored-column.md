---
title: REFRESH STORED COLUMN
sidebar_position: 3
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Databend populates `STORED` computed columns automatically for new writes. After adding a `STORED` column to an existing table with [`ALTER TABLE ... ADD COLUMN ... STORED`](alter-stored-column.md), run `REFRESH STORED COLUMN` to backfill historical data online without rewriting existing table files.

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
| `<col1>, <col2>, ...` | Optional list of `STORED` columns to refresh. Omit to refresh all unmaterialized `STORED` columns on the table together. |
| `WHERE <expr>` | Optional filter to backfill recent or hot partitions first (for example, `WHERE event_date >= '2026-01-01'`). |
| `LIMIT <n>` | Optional maximum number of data blocks to backfill in this run. Omit to process all matching data. |
| **Output (`refreshed_blocks`)** | Number of data blocks refreshed in this run. Already-backfilled data is skipped; returns `0` when backfill is complete. |

:::tip
Once all historical data for a `STORED` column is backfilled, [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite) activates automatically.
:::

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes `STORED` computed columns on the table. |

## Examples

### Prioritize Hot Data & Backfill in Batches

```sql
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 1) Backfill recent hot data first
REFRESH STORED COLUMN user_tier ON events WHERE event_date >= '2026-01-01';

-- 2) Backfill older data in batches until refreshed_blocks returns 0
REFRESH STORED COLUMN user_tier ON events LIMIT 1000;
```

### Refresh Multiple Columns Together

```sql
ALTER TABLE orders ADD COLUMN store_id VARCHAR AS (item['STORE_ID']::VARCHAR) STORED;
ALTER TABLE orders ADD COLUMN gmv DECIMAL(18, 2) AS (price * quantity) STORED;

-- Compute and backfill both columns in a single pass
REFRESH STORED COLUMNS store_id, gmv ON orders;
```
