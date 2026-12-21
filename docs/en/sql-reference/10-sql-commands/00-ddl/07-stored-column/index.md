---
title: Stored Column
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

Stored computed columns (`AS (<expr>) STORED`) persist deterministic scalar expressions and hot `VARIANT` paths as typed columnar data with dedicated Zone Map and Bloom pruning, secondary index support, and [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite).

On default Parquet Fuse tables, adding a `STORED` column via `ALTER TABLE` is an instant metadata-only operation; historical blocks are backfilled incrementally into sidecar column groups with [`REFRESH STORED COLUMN`](refresh-stored-column.md) without rewriting base Parquet files.

## Stored Column Management

| Command | Description |
|---------|-------------|
| [CREATE STORED COLUMN](create-stored-column.md) | Defines a `STORED` computed column when creating a table and enables transparent expression rewrite |
| [ALTER STORED COLUMN](alter-stored-column.md) | Adds (0-IO metadata DDL), converts (`DROP STORED`), or drops a `STORED` column on an existing table |
| [REFRESH STORED COLUMN](refresh-stored-column.md) | Incrementally materializes `STORED` columns on historical blocks into sidecar files |

## Related Topics

- [Stored Column Acceleration Guide](/guides/query/acceleration/stored-column)
- [Virtual Column vs. Stored Computed Column](/guides/query/acceleration/virtual-column#virtual-column-vs-stored-computed-column)
