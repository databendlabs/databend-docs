---
title: REFRESH SPATIAL INDEX
sidebar_position: 2
---

Databend automatically builds spatial indexes in `SYNC` mode for newly written data. Use `REFRESH SPATIAL INDEX` to incrementally backfill historical blocks that existed before the index was created, without rewriting base Parquet files.

## Syntax

```sql
REFRESH SPATIAL INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `<index_name>` | Name of the spatial index to refresh. |
| `LIMIT <n>` | Optional maximum number of unindexed **blocks** to backfill in this run. Omit to process all remaining blocks. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Already-indexed blocks are skipped; returns `0` once backfill is complete. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes the spatial index on the table (global `SUPER` is also accepted). |

## Examples

```sql
CREATE TABLE IF NOT EXISTS stores (
  store_id INT,
  location GEOMETRY
) ENGINE = FUSE;

INSERT INTO stores VALUES
  (1, TO_GEOMETRY('POINT(10 10)')),
  (2, TO_GEOMETRY('POINT(20 20)'));

-- Create the spatial index on an existing table
CREATE SPATIAL INDEX stores_location_idx ON stores(location);

-- Backfill historical blocks (use LIMIT <n> on large tables until refreshed_blocks returns 0)
REFRESH SPATIAL INDEX stores_location_idx ON stores LIMIT 1000;
```
