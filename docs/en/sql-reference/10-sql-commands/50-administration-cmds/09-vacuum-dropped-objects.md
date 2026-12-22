---
title: VACUUM DROPPED OBJECTS
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.940"/>

<EEFeature featureName='VACUUM DROPPED OBJECTS'/>

Permanently removes eligible dropped objects and reclaims their storage and metadata. This includes dropped tables, dropped view metadata, and—when scanning all databases—dropped databases. Objects purged by `VACUUM DROPPED OBJECTS` cannot be recovered with [`UNDROP TABLE`](../00-ddl/01-table/21-ddl-undrop-table.md) or [`UNDROP DATABASE`](../00-ddl/00-database/undrop-database.md).

To list dropped tables in a database first, use [`SHOW DROP TABLES`](../00-ddl/01-table/show-drop-tables.md). To clean history from an active table, use [`VACUUM TABLE`](09-vacuum-table.md).

## Syntax

```sql
VACUUM DROPPED OBJECTS [ FROM <database> ]
```

| Parameter | Description |
|-----------|-------------|
| `FROM <database>` | Restricts cleanup to the specified database in the current catalog (requires `SUPER` on `<database>`). When omitted, scans all databases in the current catalog including dropped databases (requires global `SUPER`). |

The command returns no result set.

## Retention

Dropped objects become eligible for permanent removal after `data_retention_time_in_days` (`1` day by default) expires:

```sql
SET data_retention_time_in_days = 2;
```

## Examples

```sql
-- Clean up eligible dropped objects in one database
VACUUM DROPPED OBJECTS FROM default;

-- Clean up eligible dropped objects across all databases in the current catalog
VACUUM DROPPED OBJECTS;
```
