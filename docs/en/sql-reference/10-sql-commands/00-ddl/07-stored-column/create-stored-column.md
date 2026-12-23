---
title: CREATE STORED COLUMN
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Defines one or more `STORED` computed columns when creating a table. Values are computed automatically from other columns in the same row during writes and stored as physical columns with Zone Map and optional Bloom statistics.

To add a `STORED` column to an existing table without rewriting data, see [`ALTER STORED COLUMN`](alter-stored-column.md).

## Syntax

```sql
CREATE TABLE [ IF NOT EXISTS ] [ <database>. ]<table_name> (
  <base_col> <data_type>,
  ...,
  <stored_col> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED
  -- Or: <stored_col> <data_type> [ NOT NULL | NULL ] GENERATED ALWAYS AS ( <expr> ) STORED
)
```

## Expression Rules

- `<expr>` must be a deterministic built-in scalar expression referencing base columns in the same table (no subqueries, aggregate/window functions, UDFs, or session-context functions such as `current_database()` or `timezone()`; `array_sort()` requires explicit null ordering such as `array_sort(a, 'asc', 'nulls last')`). See [Persisted Expression Restrictions](../01-table/10-ddl-create-table.md#persisted-expression-restrictions).
- Computed columns are nullable unless declared `NOT NULL`, regardless of the expression return type (for example, `BOOLEAN AS (payload['id'] IS NOT NULL) STORED`).
- Direct `INSERT` or `UPDATE` assignments to a `STORED` column are rejected; Databend updates the column automatically whenever referenced base columns change.
- A `STORED` column can be used in `CLUSTER BY`, `PARTITION BY`, `BLOOM_INDEX_COLUMNS`, and secondary indexes (`INVERTED`, `NGRAM`, `VECTOR`, `SPATIAL`); `VIRTUAL` computed columns do not support indexes.

## Transparent Expression Rewrite {/* #transparent-expression-rewrite */}

Once a `STORED` column is backfilled across the table, Databend automatically rewrites matching expressions in `SELECT`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `JOIN`, `COUNT(<expr>)`, and `MATCH(<expr>, ...)` to read the `STORED` column directly—no SQL changes required:

- **Supported expressions**: Arithmetic, boolean, and string operations (`price * quantity`, `LOWER(sku)`, `payload['id'] IS NOT NULL`), `VARIANT` path and prefix extractions (`payload['user']['tier']::VARCHAR`, `item['nested']['a']`), fixed-format date and timezone-qualified timestamp parsing (`TRY_TO_DATE(col, '%Y-%m-%d')`, `TRY_TO_TIMESTAMP(col, '%Y-%m-%dT%H:%M:%S%z')`), `ARRAY` lambda filters, and full-text [`MATCH(<expr>, '...')`](/sql/sql-functions/search-functions/match) predicates.
- **Pruning & plan inspection**: Rewritten queries skip unused source or `VARIANT` columns and use Zone Map, Bloom, and full-text index pruning. `EXPLAIN` lists matched columns under `stored columns: [...]`.

## Access Control Requirements

| Privilege | Object Type | Description |
|-----------|-------------|-------------|
| `CREATE` | Database | Creates a table containing `STORED` computed columns. |

## Examples

```sql
CREATE TABLE orders (
  order_id BIGINT,
  price DECIMAL(18, 2),
  quantity INT,
  shipping VARIANT,
  gmv DECIMAL(18, 2) AS (price * quantity) STORED,
  logistic_type VARCHAR AS (TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR)) STORED
) BLOOM_INDEX_COLUMNS = 'logistic_type';

INSERT INTO orders (order_id, price, quantity, shipping) VALUES
  (101, 29.90, 2, '{"LOGISTIC_TYPE": "fulfillment", "CARRIER": "express"}');

-- Automatically reads `logistic_type` and `gmv` without scanning `shipping`
EXPLAIN
SELECT order_id, price * quantity
FROM orders
WHERE TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR) = 'fulfillment';
```
