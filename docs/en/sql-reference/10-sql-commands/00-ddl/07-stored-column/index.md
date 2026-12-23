---
title: Stored Column
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

Stored computed columns (`AS (<expr>) STORED`) precompute scalar expressions and hot `VARIANT` paths on write and store them as typed columns—enabling Zone Map and Bloom pruning, secondary indexes, and [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite).

Adding a `STORED` column to an existing table completes immediately without rewriting table data; historical rows can be backfilled online with [`REFRESH STORED COLUMN`](refresh-stored-column.md).

## Stored Column Management

| Command | Description |
|---------|-------------|
| [CREATE STORED COLUMN](create-stored-column.md) | Defines a `STORED` computed column when creating a table |
| [ALTER STORED COLUMN](alter-stored-column.md) | Adds, converts (`DROP STORED`), or drops a `STORED` column on an existing table |
| [REFRESH STORED COLUMN](refresh-stored-column.md) | Backfills `STORED` columns on historical data online |

## Related Topics

- [Stored Column Acceleration Guide](/guides/query/acceleration/stored-column)
- [Virtual Column vs. Stored Column](/guides/query/acceleration/virtual-column#virtual-column-vs-stored-computed-column)
