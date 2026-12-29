---
title: Streams
sidebar_label: Streams
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

A [`STREAM`](/sql/sql-commands/ddl/stream/create-stream) tracks committed row-level changes (`INSERT`, `UPDATE`, `DELETE`) on a Fuse table without duplicating underlying Parquet storage—forming the change-capture building block for incremental ETL pipelines.

## 1. Stream Modes {/* #how-stream-works */}

| Mode | Clause | Captures | Typical Use |
|------|--------|----------|-------------|
| **Append-Only** (default) | `APPEND_ONLY = true` | `INSERT` rows only | Raw Bronze landing tables, logs, events, and `COPY INTO` batches |
| **Standard** | `APPEND_ONLY = false` | `INSERT` + `UPDATE` (`DELETE` + `INSERT`) + `DELETE` | Mutable operational tables and slowly changing dimensions |

Every stream exposes three hidden metadata columns alongside the table's columns: `change$action` (`'INSERT'` or `'DELETE'`), `change$is_update` (`true` when part of an `UPDATE`), and `change$row_id`.

```sql
CREATE TABLE orders (order_id BIGINT, customer_id BIGINT, amount DOUBLE);

-- Standard stream capturing INSERT, UPDATE, and DELETE
CREATE STREAM orders_stream ON TABLE orders APPEND_ONLY = false;

INSERT INTO orders VALUES (1, 101, 120.0), (2, 102, 80.0);
UPDATE orders SET amount = 150.0 WHERE order_id = 1;

-- Preview unconsumed changes (plain SELECT never advances the offset)
SELECT order_id, amount, change$action, change$is_update
FROM orders_stream
ORDER BY change$row_id;
```

## 2. Consume Changes & Incremental Multi-Stream Joins

```sql
-- Option A: Consume into a downstream table via INSERT or MERGE
INSERT INTO orders_archive
SELECT order_id, customer_id, amount FROM orders_stream;

-- Option B: Drain delta directly in a SELECT (or multi-stream JOIN) via WITH CONSUME
WITH
  o AS (SELECT customer_id, amount FROM orders_stream WITH CONSUME),
  c AS (SELECT customer_id, segment FROM customers_stream WITH CONSUME)
SELECT c.segment, SUM(o.amount) AS delta_revenue
FROM o JOIN c ON o.customer_id = c.customer_id
GROUP BY c.segment;
```

## 3. Consumption & Transaction Boundary {/* #consumption-and-no-op-dml */}

- **Read vs. consume**: A plain `SELECT` without [`WITH CONSUME`](/sql/sql-commands/query-syntax/with-consume) inspects the stream without advancing its offset.
- **No-op DML still advances**: A succeeding consuming DML statement commits the stream offset even when a `WHERE` filter matches zero rows and produces no new target table snapshot.
- **Atomicity & concurrency**: In autocommit mode, the offset commits with the statement; inside an explicit transaction, [`COMMIT`](/sql/sql-commands/ddl/transaction/commit) persists the offset and [`ROLLBACK`](/sql/sql-commands/ddl/transaction/rollback) leaves the stream unconsumed. Only one concurrent consumer can drain a given stream at a time.
- **Privileges & policies**: Creating, reading, or consuming a stream requires `SELECT` on the base table (plus `ALTER` when enabling change tracking), and enforces the base table's [masking](/guides/security/masking-policy) and [row access policies](/guides/security/row-access-policy).

Pair streams with [`Tasks`](./02-tasks.md) (`WHEN STREAM_STATUS('<db>.<stream>') = TRUE`) to automate continuous incremental pipelines.
