---
title: 历史快照与恢复（Time Travel）
sidebar_label: 历史快照与恢复
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

在数据保留期（`data_retention_time_in_days`，默认 `1` 天）内按任意历史快照查询数据、原地回滚误执行的 `UPDATE` / `DELETE` / `TRUNCATE` / `ALTER TABLE` 变更，或恢复误删的表与数据库。

## 1. 查询历史时间点状态（`SELECT ... AT`）

通过 [`FUSE_SNAPSHOT`](/sql/sql-functions/system-functions/fuse_snapshot) 查看快照列表，并使用 [`AT`](/sql/sql-commands/query-syntax/query-at) 查询历史数据（不改动当前表）：

```sql
-- 查看最近 5 个历史快照 ID 与时间戳
SELECT snapshot_id, timestamp, previous_snapshot_id
FROM fuse_snapshot('sales_data', 'orders')
LIMIT 5;

-- 按相对秒数偏移（OFFSET）、时间戳或快照 ID 查询
SELECT * FROM sales_data.orders AT (OFFSET => -300);
SELECT * FROM sales_data.orders AT (TIMESTAMP => '2026-04-16 04:44:37'::TIMESTAMP);
SELECT * FROM sales_data.orders AT (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');
```

## 2. 原地闪回数据或表结构（`FLASHBACK TO`）

使用 [`ALTER TABLE ... FLASHBACK TO`](/sql/sql-commands/ddl/table/flashback-table) 将现有 Fuse 表的数据或列结构一键回退至指定快照或时间点：

```sql
ALTER TABLE sales_data.orders
  FLASHBACK TO (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');

-- 或按时间戳回退
ALTER TABLE sales_data.orders
  FLASHBACK TO (TIMESTAMP => '2026-04-16 04:44:37'::TIMESTAMP);
```

## 3. 恢复误删的表与数据库（`UNDROP`）

使用 [`UNDROP TABLE`](/sql/sql-commands/ddl/table/ddl-undrop-table) 或 [`UNDROP DATABASE`](/sql/sql-commands/ddl/database/undrop-database) 恢复保留期内删除的对象：

```sql
SHOW DROP TABLES LIKE '%orders%';
UNDROP TABLE sales_data.orders;

SHOW DROP DATABASES LIKE '%sales_data%';
UNDROP DATABASE sales_data;

-- 按需重新授予所有权
GRANT OWNERSHIP ON sales_data.orders TO ROLE analyst_role;
```

- **注意事项**：历史快照查询（`AT`）、`FLASHBACK` 与 `UNDROP` 仅在 `data_retention_time_in_days`（默认 `1` 天）内有效，且不适用于 `TRANSIENT` 表或[数据共享（Share）表](/guides/data-management/data-sharing)。当前生效的[动态数据脱敏](/guides/security/masking-policy)与[行级访问控制策略](/guides/security/row-access-policy)同样会作用于历史快照查询。若当前已存在同名对象，请先[重命名现有表](/sql/sql-commands/ddl/table/ddl-rename-table)或[数据库](/sql/sql-commands/ddl/database/ddl-alter-database)。
- **集群级灾备**：私有化部署集群备份请使用 `databend-metactl` 导出元数据（参阅 [Meta 服务备份与恢复](/guides/self-hosted/deployment/production/metasrv-backup-restore)）并配合对象存储桶备份；开启 S3 版本控制场景下的底层快照修复请参阅 [`SYSTEM$FUSE_AMEND`](/sql/sql-functions/table-functions/fuse-amend)。
