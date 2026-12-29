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
-- Recommended: compact small files, re-cluster (if CLUSTER BY is set), drop TTL-expired rows, and refresh indexes/columns
OPTIMIZE TABLE default.orders;

-- Backfill newly added STORED columns or indexes in one scan without rewriting data blocks
OPTIMIZE TABLE default.orders REFRESH;
```

## Command Reference

- [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) — Retention rules, snapshot-tag protection, and optional single-table scopes
- [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) — Default all-in-one optimization, single-pass `REFRESH`, and targeted `COMPACT` / `RECLUSTER` options
