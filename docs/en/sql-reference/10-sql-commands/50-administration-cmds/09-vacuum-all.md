---
title: VACUUM ALL
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VACUUM ALL'/>

Runs the following cleanup operations in order:

1. [VACUUM TABLES](09-vacuum-tables.md): Cleans eligible snapshots, blocks, virtual column sidecars, secondary indexes (including dropped and spatial indexes), and table statistics from writable FUSE tables across non-system databases in the current catalog.
2. [VACUUM DROPPED OBJECTS](09-vacuum-dropped-objects.md): Cleans eligible dropped objects across databases in the current catalog, including dropped databases.
3. [VACUUM TEMPORARY FILES](09-vacuum-temp-files.md): Cleans the tenant's temporary spill files and inactive temporary-table sessions using the default retention and no explicit limit.

Each step follows its own retention and protection rules. Current data in active tables is preserved; cleaned history and dropped objects cannot be recovered. Temporary spill-file retention is separate from `data_retention_time_in_days`.

## Syntax

```sql
VACUUM ALL
```

Requires global `SUPER` privilege. There is no database filter or command option. The command does not return a result set.

A failure that propagates from one step stops execution before the following steps. Per-table errors handled by batch cleanup retain the behavior described in [VACUUM TABLES](09-vacuum-tables.md). Cleanup already completed is not rolled back.

## Example

```sql
VACUUM ALL;
```
