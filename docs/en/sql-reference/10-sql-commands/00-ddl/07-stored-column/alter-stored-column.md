---
title: ALTER STORED COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Adds, converts, or drops a `STORED` computed column on an existing table.

Adding a `STORED` column completes immediately without rewriting existing table data: queries work right away, new writes populate the column automatically, and [`REFRESH STORED COLUMN`](refresh-stored-column.md) backfills historical data online.

## Syntax

```sql
-- Add a STORED computed column
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  ADD [ COLUMN ] <col_name> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED [ FIRST | AFTER <existing_col> ]

-- Convert a backfilled STORED column into a regular writable column
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  MODIFY [ COLUMN ] <col_name> DROP STORED

-- Drop a STORED column
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  DROP [ COLUMN ] <col_name>
```

## Usage Notes

| Operation | Behavior |
|-----------|----------|
| `ADD COLUMN ... STORED` | Completes immediately; historical rows evaluate `<expr>` on read until backfilled, while new `INSERT`, `COPY INTO`, `UPDATE`, and `MERGE` rows store the column directly. |
| [`REFRESH STORED COLUMN`](refresh-stored-column.md) | Backfills historical data online (`WHERE` and `LIMIT` supported). Once backfill completes, [transparent expression rewrite](create-stored-column.md#transparent-expression-rewrite) takes effect automatically, and secondary indexes on the column can be refreshed. |
| `MODIFY COLUMN ... DROP STORED` | Converts a backfilled `STORED` column into a regular writable column in place. |

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `ALTER` | Table | Adds, converts, or drops `STORED` computed columns on the table. |

## Examples

```sql
-- 1. Add a STORED column online (immediately queryable)
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 2. Backfill historical data online without rewriting existing table files
REFRESH STORED COLUMN user_tier ON events;

-- 3. Optional: convert into a regular writable column after backfill
ALTER TABLE events MODIFY COLUMN user_tier DROP STORED;
```
