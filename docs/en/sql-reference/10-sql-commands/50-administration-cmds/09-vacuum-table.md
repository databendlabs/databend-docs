---
title: VACUUM TABLE
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VACUUM TABLE'/>

Permanently removes expired historical snapshots and their unreferenced files from a writable FUSE table to reclaim object storage. Cleanup covers unreferenced segments, Parquet data blocks, virtual column sidecars (`_vb_v2` and legacy `_vb`), secondary indexes (Bloom, inverted, vector, and spatial, including dropped indexes), and table statistics (`_ts`). Current table data remains available.

See also: [`VACUUM TABLES`](09-vacuum-tables.md), [`VACUUM DROPPED OBJECTS`](09-vacuum-dropped-objects.md), [`VACUUM ALL`](09-vacuum-all.md).

## Syntax

```sql
VACUUM TABLE [ <database>. ]<table>
```

- Uses the current database when `<database>` is omitted, operating in the current catalog.
- Requires `SUPER` privilege on the table. Supports writable FUSE tables only.
- Returns no result set.

## Retention and Snapshot Tags

- **Time and count retention**: Cleanup respects `data_retention_time_in_days` (`1` day by default), or `data_retention_num_snapshots_to_keep` when set to a nonzero value. Once purged, historical snapshots cannot be queried with Time Travel (`AT`) or restored with [`FLASHBACK TABLE`](../00-ddl/01-table/70-flashback-table.md).
- **Snapshot tag protection**: Snapshots referenced by unexpired [snapshot tags](../00-ddl/21-table-versioning/01-create-snapshot-tag.md) (including tags without `RETAIN`) and all files they reference are protected from cleanup. Expired tags no longer protect snapshots and are removed best-effort during cleanup.

```sql
-- Adjust retention window for subsequent VACUUM runs in this session
SET data_retention_time_in_days = 2;
```

## Examples

```sql
CREATE OR REPLACE TABLE vacuum_example (id INT);
INSERT INTO vacuum_example VALUES (1), (2);
DELETE FROM vacuum_example WHERE id = 1;

-- Reclaim expired historical snapshots and sidecar files
VACUUM TABLE vacuum_example;
```

Compaction and storage reclamation are separate steps. Compact small segments/blocks first, then run `VACUUM TABLE` to purge eligible historical files:

```sql
OPTIMIZE TABLE vacuum_example COMPACT;
VACUUM TABLE vacuum_example;
```
