---
title: REFRESH VIRTUAL COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VIRTUAL COLUMN'/>

Databend builds virtual columns automatically for newly written `VARIANT` data. Use `REFRESH VIRTUAL COLUMN` to backfill virtual columns online for existing historical data without rewriting table files.

## Syntax

```sql
REFRESH VIRTUAL COLUMN
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
[ OVERWRITE ]
```

## Parameters & Output

| Element | Description |
|---------|-------------|
| `LIMIT <n>` | Optional maximum number of data blocks to backfill in this run. Omit to process all remaining data. |
| `OVERWRITE` | Rebuilds virtual columns even for data blocks that already have them. |
| **Output (`refreshed_blocks`)** | Number of data blocks refreshed in this run. Already-refreshed data is skipped; returns `0` when backfill is complete. |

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
