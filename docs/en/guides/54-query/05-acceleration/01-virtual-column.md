---
title: Virtual Column
sidebar_label: Virtual Column
sidebar_position: 3
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

Virtual columns automatically extract frequently queried paths from [`VARIANT`](/sql/sql-reference/data-types/variant) JSON data into columnar storage—giving semi-structured JSON queries columnar scan speed with zero DDL or configuration.

## When to Use

- **Dynamic or evolving JSON schemas**: Ingest webhooks, application logs, CDC payloads, or third-party events directly into a `VARIANT` column when fields change frequently.
- **Ad-hoc queries on wide JSON**: Read a few nested fields (`payload['service']`, `payload['tags'][0]`) across millions of rows without scanning the full JSON document.
- **Zero-DDL acceleration on existing tables**: Backfill virtual columns online for historical data with [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) without rewriting table data.

## Quick Start

```sql
-- 1. Load JSON into a VARIANT column (virtual columns are built automatically on write)
CREATE TABLE app_events (
  id      BIGINT,
  payload VARIANT
);

INSERT INTO app_events VALUES
  (1, '{"service": "checkout", "latency_ms": 42, "tags": ["prod", "us-east"]}'),
  (2, '{"service": "search",   "latency_ms": 15, "tags": ["prod", "eu-west"]}');

-- Optional: backfill historical data written before enabling virtual columns
-- REFRESH VIRTUAL COLUMN ON app_events LIMIT 1000;

-- 2. View extracted paths and inferred types
SHOW VIRTUAL COLUMNS WHERE table = 'app_events' AND database = 'default';

-- 3. Confirm virtual column usage in EXPLAIN (`virtual columns: [payload['service'], ...]`)
EXPLAIN
SELECT payload['service'], payload['latency_ms'], payload['tags'][0]
FROM app_events;
```

## Virtual Column vs. Stored Column {/* #virtual-column-vs-stored-computed-column */}

Both features speed up `VARIANT` queries and can be used on the same table:

| Dimension | Virtual Column | [`STORED` Column](02-stored-column.md) |
|-----------|----------------|----------------------------------------|
| **Best fit** | Evolving JSON schemas and ad-hoc path queries | Stable hot filter/join/aggregation keys and calculated metrics |
| **Schema setup** | Automatic on write, no DDL required | Defined explicitly via [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) or [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) |
| **Expressions** | `VARIANT` object and array paths | Any deterministic expression (`VARIANT` paths, math/string functions, date parsing, `ARRAY` lambdas) |
| **Indexes & pruning** | Columnar projection and range pruning | Zone Map & Bloom pruning, `CLUSTER BY` / `PARTITION BY`, secondary indexes, and [transparent expression rewrite](/sql/sql-commands/ddl/stored-column/create-stored-column#transparent-expression-rewrite) |

## Related Commands

| Command | Purpose |
|---------|---------|
| [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) | Backfill virtual columns on historical data (`LIMIT` and `OVERWRITE` supported) |
| [`SHOW VIRTUAL COLUMNS`](/sql/sql-commands/ddl/virtual-column/show-virtual-columns) | List extracted virtual column paths and inferred data types |
| [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) | Reclaim unused virtual column storage on a table |
| [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) | Reclaim expired snapshots and unused storage across the tenant |
| [`system.virtual_columns`](/sql/sql-reference/system-tables/system-virtual-columns) | Query extracted virtual columns across tables |
