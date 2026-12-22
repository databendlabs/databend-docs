---
title: Maintenance
sidebar_label: Maintenance
---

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

Most tables do not need manual optimization. Run [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) only on a specific table when queries slow down after heavy incremental writes:

- **Too many tiny files after frequent small `INSERT` / streaming writes**:
  ```sql
  OPTIMIZE TABLE default.events COMPACT;
  ```
- **Degraded block pruning on a [`CLUSTER BY`](/guides/query/acceleration/cluster-key) table after incremental updates**:
  ```sql
  OPTIMIZE TABLE default.orders RECLUSTER;
  ```

## Command Reference

- [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) — Retention rules, snapshot-tag protection, and optional single-table scopes
- [`OPTIMIZE TABLE`](/sql/sql-commands/maintenance/optimize-table) — `COMPACT`, `COMPACT SEGMENT`, and `RECLUSTER [FINAL | WHERE | LIMIT]` options
