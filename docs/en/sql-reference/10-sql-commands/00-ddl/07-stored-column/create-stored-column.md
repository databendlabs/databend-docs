---
title: CREATE STORED COLUMN
sidebar_position: 1
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

Defines one or more `STORED` computed columns when creating a table. Values are evaluated automatically from other columns in the same row during writes and persisted physically in Parquet blocks with dedicated Zone Map and optional Bloom index statistics.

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

- `<expr>` must be a deterministic built-in scalar expression referencing base columns in the same table (no subqueries, aggregate/window functions, UDFs, or session-context functions such as `current_database()` or `timezone()`; `array_sort()` must specify explicit null ordering such as `array_sort(a, 'asc', 'nulls last')`). See [Persisted Expression Restrictions](../01-table/10-ddl-create-table.md#persisted-expression-restrictions).
- Computed columns (`STORED` and `VIRTUAL`) are nullable by default when `NOT NULL` is omitted, even if `<expr>` produces a non-null type (such as `payload['id'] IS NOT NULL` or `LOWER(sku)`).
- Direct `INSERT` or `UPDATE` assignments to a `STORED` column are rejected; Databend computes and updates the column automatically whenever referenced base columns change.
- A `STORED` column can be used in `CLUSTER BY`, `PARTITION BY`, `BLOOM_INDEX_COLUMNS`, and secondary indexes (`INVERTED`, `NGRAM`, `VECTOR`, `SPATIAL`). `VIRTUAL` computed columns have no persisted physical storage and cannot be indexed.

## Transparent Expression Rewrite

When `enable_stored_column_rewrite = 1` (default) and a `STORED` column is materialized across all blocks of the table, Databend transparently rewrites matching deterministic expressions in `SELECT`, `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`, `JOIN`, `COUNT(<expr>)`, and `MATCH(<expr>, ...)` to read the `STORED` column directly—no SQL changes required:

- **Matched expressions**:
  - Arithmetic, boolean, and string expressions (`price * quantity`, `LOWER(sku)`, `payload['id'] IS NOT NULL`).
  - `VARIANT` path casts (`payload['user']['tier']::VARCHAR`, `get_path(payload, 'user.tier')::VARCHAR`), deeper `VARIANT` prefix paths (`item['nested']['a']` routed through a `STORED` `item['nested']` column), and `ARRAY` lambda filters.
  - Session-independent date and timestamp parsing: constant-format `TO_DATE` / `TRY_TO_DATE` (`TRY_TO_DATE(payload['day']::STRING, '%Y-%m-%d')`) and explicit-offset (`%z`, `%:z`, `TZH:TZM`) or Unix-epoch (`%s`) `TO_TIMESTAMP` / `TRY_TO_TIMESTAMP` (`TRY_TO_TIMESTAMP(payload['ts']::STRING, '%Y-%m-%dT%H:%M:%S%.f%z')`). Format strings with literal offsets without `%z` (for example `'%Y-%m-%dT%H:%M:%S-04:00'`) depend on the session `timezone` and are not rewritten.
  - Full-text [`MATCH(<expr>, '...')`](/sql/sql-functions/search-functions/match) predicates on expressions backed by an `INVERTED INDEX` `STORED` column.
- **Pruning & observability**: Rewritten scans skip reading unused source or raw `VARIANT` columns and apply Zone Map, Bloom index, Inverted index, and Prewhere pruning. `EXPLAIN` lists routed columns under `stored columns: [...]` on `TableScan`; `EXPLAIN ANALYZE` emits an `Optimization hint` when raw `VARIANT` accounts for `>= 50%` of scan read bytes.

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

-- Transparently routes the WHERE predicate to `logistic_type` and prunes via its Bloom index
EXPLAIN
SELECT order_id, price * quantity
FROM orders
WHERE TRY_CAST(shipping['LOGISTIC_TYPE']::VARCHAR AS VARCHAR) = 'fulfillment';
```
