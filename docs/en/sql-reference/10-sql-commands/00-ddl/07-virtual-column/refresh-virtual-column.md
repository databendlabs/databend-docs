---
title: REFRESH VIRTUAL COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

<EEFeature featureName='VIRTUAL COLUMN'/>

Databend automatically builds virtual column sidecars (`_vb_v2`) for newly written `VARIANT` data (enabled by default since v1.2.832). Use `REFRESH VIRTUAL COLUMN` to incrementally backfill historical blocks—such as data loaded before enabling `enable_virtual_column = true`—without rewriting base Parquet files.

## Syntax

```sql
REFRESH VIRTUAL COLUMN
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ WHERE { segment_location = '<path>' | block_location = '<path>' } ]
[ LIMIT <n> ]
[ OVERWRITE ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `WHERE ...` | Optional equality predicate targeting a single metadata path (`segment_location = '<path>'` or `block_location = '<path>'`). |
| `LIMIT <n>` | Optional maximum number of unmaterialized **blocks** to backfill in this run. Omit to process all remaining blocks. |
| `OVERWRITE` | Rebuilds virtual column sidecar files even for blocks that already have them. |
| **Output (`refreshed_blocks`)** | Returns a single `UInt64` row indicating the number of blocks refreshed. Already-refreshed blocks—including `VARIANT` blocks with zero extractable subpaths—are skipped; returns `0` once backfill is complete. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `SUPER` | Table | Refreshes virtual columns on the table. |

## Examples

```sql
CREATE TABLE events (id INT, payload VARIANT);

INSERT INTO events VALUES
  (1, '{"id": 1, "service": "databend"}'),
  (2, '{"id": 2, "service": "search"}');

-- Backfill virtual columns (use LIMIT <n> on large tables until refreshed_blocks returns 0)
REFRESH VIRTUAL COLUMN ON events LIMIT 1000;

SHOW VIRTUAL COLUMNS WHERE table = 'events' AND database = 'default';
```
