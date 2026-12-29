---
title: Maintenance
sidebar_label: Maintenance
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

Databend writes immutable Parquet snapshots on object storage and automatically compacts normal bulk loads (`COPY INTO`, `REPLACE INTO`). Day-to-day maintenance requires only two commands: **`VACUUM ALL`** for scheduled storage cleanup, and **`OPTIMIZE TABLE`** on demand when small writes slow down a table.

## 1. Reclaim Expired Storage (`VACUUM ALL`) {/* #vacuum */}

Updates, compactions, and `DROP TABLE` keep historical files for `1` day (`data_retention_time_in_days = 1`) so you can run Time Travel queries or `UNDROP`. Run [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) (Enterprise Edition) to permanently delete all expired snapshots, dropped objects, and temporary spill files in one command:

```sql
-- Run manually
VACUUM ALL;

-- Recommended: schedule once daily during off-peak hours
CREATE TASK IF NOT EXISTS daily_vacuum
  WAREHOUSE = 'default'
  SCHEDULE = USING CRON '0 0 3 * * *' 'UTC'
AS
  VACUUM ALL;

ALTER TASK daily_vacuum RESUME;
```

## 2. Optimize Slow Tables (`OPTIMIZE TABLE`, On-Demand)

Most tables do not need manual optimization. Run [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) online without blocking concurrent writes when queries slow down after heavy incremental updates, or after you add new indexes or `STORED` columns:

```sql
-- Recommended: runs 3 stages in order (each commits independently and returns a status row):
--   1. COMPACT   : merge small Parquet blocks & segments (also drops TTL-expired rows if TTL is set)
--   2. RECLUSTER : 1-pass cluster-key sort on overlapping blocks (only if CLUSTER BY is defined)
--   3. REFRESH   : single-pass backfill of missing STORED columns, secondary indexes, and VARIANT virtual columns
OPTIMIZE TABLE default.orders;

-- Backfill newly added STORED columns or indexes only (single scan, no block rewrite)
OPTIMIZE TABLE default.orders REFRESH;
```

| Order | Stage | What `OPTIMIZE TABLE <table>` Does | When Executed |
|-------|-------|------------------------------------|---------------|
| **1** | `COMPACT` | Merges small Parquet blocks and fragmented segments, drops TTL-expired rows, and builds indexes/virtual columns inline on rewritten blocks | Always (`CLEAN` if already compact) |
| **2** | `RECLUSTER` | Runs 1 pass of cluster-key sorting on overlapping blocks (not `FINAL`), drops TTL-expired rows, and builds indexes/virtual columns inline | Only when `CLUSTER BY` is defined |
| **3** | `REFRESH` | Scans remaining untouched blocks once to backfill any missing `STORED` columns, `INVERTED`/`NGRAM`/`VECTOR`/`SPATIAL` indexes, and `VARIANT` virtual columns | Always (`CLEAN` if nothing is missing) |

## Command Reference

- [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) — Retention rules, snapshot-tag protection, and optional single-table scopes
- [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) — Output columns, batch `OPTIMIZE TABLES ... REFRESH`, and targeted `COMPACT` / `RECLUSTER` options
