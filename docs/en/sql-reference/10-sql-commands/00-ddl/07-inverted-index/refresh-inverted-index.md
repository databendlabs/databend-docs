---
title: REFRESH INVERTED INDEX
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.405"/>

Databend automatically builds inverted indexes in `SYNC` mode for newly written data. Use `REFRESH INVERTED INDEX` to incrementally backfill historical blocks that existed before the index was created, without rewriting base Parquet files.

## Syntax

```sql
REFRESH INVERTED INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `<index_name>` | Name of the inverted index to refresh. |
| `LIMIT <n>` | Optional maximum number of unindexed **blocks** to backfill in this run. Omit to process all remaining blocks. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Already-indexed blocks are skipped; returns `0` once backfill is complete. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes the inverted index on the table (global `SUPER` is also accepted). |

## Examples

```sql
CREATE TABLE IF NOT EXISTS customer_feedback (id INT, body STRING);
INSERT INTO customer_feedback VALUES
  (1, 'Great coffee beans'),
  (2, 'Needs fresh roasting');

-- Create the inverted index on an existing table
CREATE INVERTED INDEX customer_feedback_idx ON customer_feedback(body);

-- Backfill historical blocks (use LIMIT <n> on large tables until refreshed_blocks returns 0)
REFRESH INVERTED INDEX customer_feedback_idx ON customer_feedback LIMIT 1000;
```
