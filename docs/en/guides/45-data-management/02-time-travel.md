---
title: Time Travel & Recovery
sidebar_label: Time Travel
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

Query historical table snapshots, revert accidental `UPDATE` / `DELETE` / `TRUNCATE` / `ALTER TABLE` mutations in place, or restore dropped tables and databases within the retention period (`data_retention_time_in_days`, `1` day by default).

## 1. Query Historical State (`SELECT ... AT`)

Inspect snapshots via [`FUSE_SNAPSHOT`](/sql/sql-functions/system-functions/fuse_snapshot) and query prior states with [`AT`](/sql/sql-commands/query-syntax/query-at) without modifying the table:

```sql
-- List recent snapshots and timestamps
SELECT snapshot_id, timestamp, previous_snapshot_id
FROM fuse_snapshot('sales_data', 'orders')
LIMIT 5;

-- Query by relative offset (seconds), timestamp, or snapshot ID
SELECT * FROM sales_data.orders AT (OFFSET => -300);
SELECT * FROM sales_data.orders AT (TIMESTAMP => '2026-04-16 04:44:37'::TIMESTAMP);
SELECT * FROM sales_data.orders AT (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');
```

## 2. Revert Data or Schema in Place (`FLASHBACK TO`)

Use [`ALTER TABLE ... FLASHBACK TO`](/sql/sql-commands/ddl/table/flashback-table) on an existing Fuse table to roll back unwanted data modifications or schema changes:

```sql
ALTER TABLE sales_data.orders
  FLASHBACK TO (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');

-- Or revert by timestamp
ALTER TABLE sales_data.orders
  FLASHBACK TO (TIMESTAMP => '2026-04-16 04:44:37'::TIMESTAMP);
```

## 3. Restore Dropped Tables & Databases (`UNDROP`)

Restore dropped objects with [`UNDROP TABLE`](/sql/sql-commands/ddl/table/ddl-undrop-table) or [`UNDROP DATABASE`](/sql/sql-commands/ddl/database/undrop-database):

```sql
SHOW DROP TABLES LIKE '%orders%';
UNDROP TABLE sales_data.orders;

SHOW DROP DATABASES LIKE '%sales_data%';
UNDROP DATABASE sales_data;

-- Re-grant ownership if required
GRANT OWNERSHIP ON sales_data.orders TO ROLE analyst_role;
```

- **Limits**: Time Travel (`AT`), `FLASHBACK`, and `UNDROP` work only within `data_retention_time_in_days` (default `1` day) and do not apply to `TRANSIENT` or [shared tables](/guides/data-management/data-sharing). Active [masking](/guides/security/masking-policy) and [row access policies](/guides/security/row-access-policy) remain enforced on historical snapshots. If a new object already uses the same name, [rename the existing table](/sql/sql-commands/ddl/table/ddl-rename-table) or [database](/sql/sql-commands/ddl/database/ddl-alter-database) first.
- **Cluster disaster recovery**: For self-hosted cluster backups, export metadata with `databend-metactl` (see [Backup and Restore Meta Service](/guides/self-hosted/deployment/production/metasrv-backup-restore)) and back up your object-storage bucket; for S3 bucket-versioning emergency snapshot repair, see [`SYSTEM$FUSE_AMEND`](/sql/sql-functions/table-functions/fuse-amend).
