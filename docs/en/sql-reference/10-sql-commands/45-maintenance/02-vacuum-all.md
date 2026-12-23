---
title: VACUUM ALL
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VACUUM ALL'/>

Reclaims object-storage space across the tenant in a single command by cleaning:

1. **Expired table history**: Unreferenced snapshots, Parquet blocks, virtual column sidecars, secondary indexes, and table statistics across all non-system databases in the current catalog.
2. **Expired dropped objects**: Dropped tables, views, and databases past the retention window.
3. **Expired temporary files**: Query spill files (`3`-day default retention) and inactive temporary-table sessions.

Active table data is untouched. Once purged, historical snapshots and dropped objects cannot be restored via [`FLASHBACK TABLE`](../00-ddl/01-table/70-flashback-table.md) or [`UNDROP TABLE`](../00-ddl/01-table/21-ddl-undrop-table.md).

## Syntax

```sql
VACUUM ALL
```

Requires global `SUPER` privilege and returns no result set.

## Retention Rules

- **Retention window**: Table snapshots and dropped objects are retained for `data_retention_time_in_days` (`1` day by default), or `data_retention_num_snapshots_to_keep` when set to a nonzero value on a table.
- **Snapshot tags**: Unexpired [snapshot tags](../00-ddl/21-table-versioning/01-create-snapshot-tag.md) protect their referenced snapshots and data files until the tag expires or is dropped.

## Examples

```sql
-- Reclaim all eligible expired storage across the tenant
VACUUM ALL;

-- Optional: schedule daily off-peak cleanup at 03:00 UTC
CREATE TASK IF NOT EXISTS daily_vacuum
  WAREHOUSE = 'default'
  SCHEDULE = USING CRON '0 0 3 * * *' 'UTC'
AS
  VACUUM ALL;

ALTER TASK daily_vacuum RESUME;
```

<DetailsWrap>

<details>
<summary>Scoped Cleanup (Single Table, Database, or Temporary Files Only)</summary>

Use `VACUUM ALL` for routine cluster maintenance. Use the scoped forms below only when you hold table/database-level `SUPER` instead of global `SUPER`, or need to clean a single target immediately:

| Scoped Command | Scope | Required Privilege |
|----------------|-------|--------------------|
| `VACUUM TABLE [<db>.]<table>` | Expired snapshots and sidecar files of one writable Fuse table | `SUPER` on `<table>` |
| `VACUUM VIRTUAL COLUMN FROM [<db>.]<table>` | Detaches `_vb_v2` virtual column sidecars in metadata when `enable_virtual_column = false` (`0` base-block rewrites) and removes expired unreferenced virtual column files | `SUPER` on `<table>` |
| `VACUUM TABLES [FROM <db>]` | Expired history of all writable Fuse tables in `<db>` (or current catalog) | `SUPER` on `<db>` (or global `SUPER`) |
| `VACUUM DROPPED OBJECTS [FROM <db>]` | Expired dropped tables/views in `<db>` (or dropped databases across catalog) | `SUPER` on `<db>` (or global `SUPER`) |
| `VACUUM TEMPORARY FILES [RETAIN <n> {DAYS \| SECONDS}] [LIMIT <n>]` | Tenant query spill files and inactive temp-table sessions only | Global `SUPER` |

</details>

</DetailsWrap>
