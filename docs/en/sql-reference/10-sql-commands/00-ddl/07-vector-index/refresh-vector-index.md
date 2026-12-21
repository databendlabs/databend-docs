---
title: REFRESH VECTOR INDEX
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

Databend automatically builds vector indexes for newly written data using the current index definition. Use `REFRESH VECTOR INDEX` to incrementally build missing or current-format vector index bundles on historical blocks without rewriting base Parquet files.

## Syntax

```sql
REFRESH VECTOR INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `<index_name>` | Name of the vector index to refresh. |
| `LIMIT <n>` | Optional maximum number of unindexed or legacy-format **blocks** to backfill in this run. Omit to process all remaining blocks. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Blocks that already match the current index definition and bundle format are skipped; returns `0` once complete. |

:::note
Run `REFRESH VECTOR INDEX` after creating an index on existing data, replacing an index definition (for example, enabling [`refine = true`](create-vector-index.md#fp16-refinement)), or upgrading blocks that only carry pre-v1.2.957 legacy index files. Legacy index files remain readable for older snapshots and are reclaimed by `VACUUM TABLE` once unreferenced.
:::

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes the vector index on the table (global `SUPER` is also accepted). |

## Examples

```sql
CREATE TABLE products (
  id INT,
  name VARCHAR,
  embedding VECTOR(4)
) ENGINE = FUSE;

INSERT INTO products VALUES
  (1, 'Product A', [0.1, 0.2, 0.3, 0.4]),
  (2, 'Product B', [0.5, 0.6, 0.7, 0.8]),
  (3, 'Product C', [0.9, 1.0, 1.1, 1.2]);

-- Create vector index on existing data
CREATE VECTOR INDEX idx_embedding ON products(embedding) distance = 'cosine';

-- Backfill historical blocks (use LIMIT <n> on large tables until refreshed_blocks returns 0)
REFRESH VECTOR INDEX idx_embedding ON products LIMIT 1000;
```
