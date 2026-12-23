---
title: Virtual Column
sidebar_label: Virtual Column
sidebar_position: 3
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

Virtual columns (`enable_virtual_column = true`, enabled by default since v1.2.832) automatically extract subpaths from [`VARIANT`](/sql/sql-reference/data-types/variant) JSON documents into typed columnar sidecar files (`_vb_v2`)—giving semi-structured JSON queries columnar scan speed with zero schema DDL.

## When to Use

- **Dynamic or evolving JSON schemas**: Ingest webhooks, application telemetry, CDC payloads, or third-party API events straight into a `VARIANT` column when upstream fields change frequently and cannot be fixed upfront.
- **Ad-hoc exploration over wide JSON payloads**: Query a handful of nested fields (`payload['service']`, `payload['tags'][0]`) across millions of wide JSON rows while reading only those paths' columnar sidecars.
- **Zero-DDL acceleration on historical `VARIANT` tables**: Backfill `_vb_v2` sidecars online for existing tables via [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) without rewriting base Parquet files.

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

-- Optional: backfill tables loaded before enabling virtual columns
-- REFRESH VIRTUAL COLUMN ON app_events LIMIT 1000;

-- 2. View auto-discovered paths and inferred columnar types
SHOW VIRTUAL COLUMNS WHERE table = 'app_events' AND database = 'default';

-- 3. Confirm sidecar usage in EXPLAIN (`virtual columns: [payload['service'], ...]`)
EXPLAIN
SELECT payload['service'], payload['latency_ms'], payload['tags'][0]
FROM app_events;
```

## Virtual Column vs. Stored Column {/* #virtual-column-vs-stored-computed-column */}

Both capabilities accelerate `VARIANT` analytics and can coexist on the same table (`EXPLAIN ANALYZE` suggests them whenever raw `VARIANT` exceeds `50%` of scan bytes):

| Dimension | Virtual Column | [`STORED` Column](02-stored-column.md) |
|-----------|----------------|----------------------------------------|
| **Best scenario** | Dynamic, evolving JSON schemas with many ad-hoc paths | Stable hot filter/join/aggregation keys and derived metrics |
| **Schema setup** | Zero DDL—auto-discovers `VARIANT` paths on write | Explicit typed column via [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) or `0`-IO [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) |
| **Expressions** | `VARIANT` object and array paths | Any deterministic scalar expression (`VARIANT` paths, arithmetic, string functions, `ARRAY` lambdas) |
| **Indexes & pruning** | Columnar sidecar projection & pruning | Dedicated Zone Map & Bloom pruning, `CLUSTER BY` / `PARTITION BY`, secondary indexes, and [transparent expression rewrite](/sql/sql-commands/ddl/stored-column/create-stored-column#transparent-expression-rewrite) |

## Related Commands

| Command | Purpose |
|---------|---------|
| [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) | Incrementally build `_vb_v2` sidecars on historical blocks (`LIMIT` and `OVERWRITE` supported) |
| [`SHOW VIRTUAL COLUMNS`](/sql/sql-commands/ddl/virtual-column/show-virtual-columns) | List auto-extracted virtual column paths and inferred data types |
| [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) | Detach `_vb_v2` sidecars in metadata after `enable_virtual_column = false` (`0` base-block rewrites) and purge expired unreferenced sidecars |
| [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) | Reclaim expired snapshots and unreferenced virtual column sidecar files across the tenant |
| [`FUSE_VIRTUAL_COLUMN()`](/sql/sql-functions/system-functions/fuse_virtual_column) | Inspect block-level virtual column metadata |
