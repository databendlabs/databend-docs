---
title: REFRESH NGRAM INDEX
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.726"/>

Databend automatically builds Ngram indexes for newly written data. Use `REFRESH NGRAM INDEX` to incrementally backfill historical blocks that existed before the index was created, without rewriting base Parquet files.

## Syntax

```sql
REFRESH NGRAM INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `<index_name>` | Name of the Ngram index to refresh. |
| `LIMIT <n>` | Optional maximum number of unindexed **blocks** to backfill in this run. Omit to process all remaining blocks. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Already-indexed blocks are skipped; returns `0` once backfill is complete. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Refreshes the Ngram index on the table (global `SUPER` is also accepted). |

## Examples

```sql
CREATE TABLE IF NOT EXISTS amazon_reviews_ngram (review_id INT, review STRING);
INSERT INTO amazon_reviews_ngram VALUES
  (1, 'coffee beans from Colombia'),
  (2, 'best roasting kit');

-- Create the Ngram index on an existing table
CREATE NGRAM INDEX idx_review_ngram ON amazon_reviews_ngram(review) gram_size = 3;

-- Backfill historical blocks (use LIMIT <n> on large tables until refreshed_blocks returns 0)
REFRESH NGRAM INDEX idx_review_ngram ON amazon_reviews_ngram LIMIT 1000;
```
