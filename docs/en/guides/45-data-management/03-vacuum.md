---
title: Storage Vacuum
sidebar_label: Storage Vacuum
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='Storage Vacuum'/>

Deleting rows or dropping tables retains underlying Parquet files on object storage until `data_retention_time_in_days` (`1` day by default) expires. Use `VACUUM` to permanently purge expired table history, dropped objects, and temporary spill files.

## 1. Choose a `VACUUM` Scope {/* #vacuum */}

| Command | Cleanup Scope | Required Privilege |
|---------|---------------|--------------------|
| [`VACUUM TABLE <db.tbl>`](/sql/sql-commands/administration-cmds/vacuum-table) | Expired snapshots, blocks, virtual columns, indexes, and statistics of one writable Fuse table | `SUPER` on table |
| [`VACUUM TABLES [FROM <db>]`](/sql/sql-commands/administration-cmds/vacuum-tables) | Expired history across one database or all non-system databases | `SUPER` on database (or global `SUPER` without `FROM`) |
| [`VACUUM DROPPED OBJECTS [FROM <db>]`](/sql/sql-commands/administration-cmds/vacuum-dropped-objects) | Expired dropped tables and databases (cannot be `UNDROP`ped afterward) | `SUPER` on database (or global `SUPER` without `FROM`) |
| [`VACUUM TEMPORARY FILES [RETAIN <n> DAYS]`](/sql/sql-commands/administration-cmds/vacuum-temp-files) | Tenant spill files (default 3-day retention) and inactive temp sessions | Global `SUPER` |
| [`VACUUM ALL`](/sql/sql-commands/administration-cmds/vacuum-all) | Runs table history, dropped objects, and temporary file cleanup in order | Global `SUPER` |

## 2. Reclaim Storage & Tune Retention

```sql
-- Adjust historical retention period (days)
SET data_retention_time_in_days = 2;

-- Compact small segments first, then purge expired history on a single table
OPTIMIZE TABLE default.orders COMPACT;
VACUUM TABLE default.orders;

-- Purge expired dropped tables/databases in a database
VACUUM DROPPED OBJECTS FROM default;

-- Override temporary spill retention (default 3 days) or run all steps
VACUUM TEMPORARY FILES RETAIN 2 DAYS;
VACUUM ALL;
```

- **Snapshot tag protection**: Unexpired [snapshot tags](/sql/sql-commands/ddl/table-versioning/create-snapshot-tag) protect referenced snapshots and blocks from `VACUUM TABLE` cleanup until the tag expires or is dropped.
- **Irreversibility**: Once purged by `VACUUM`, historical snapshots and dropped objects cannot be recovered via `FLASHBACK` or `UNDROP`.
