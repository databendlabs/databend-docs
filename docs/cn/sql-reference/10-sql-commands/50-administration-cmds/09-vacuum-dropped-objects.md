---
title: VACUUM DROPPED OBJECTS
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.940"/>

<EEFeature featureName='VACUUM DROPPED OBJECTS'/>

永久清理已超过保留期的已删除对象并回收其对象存储空间与元数据，涵盖已删除的表、已删除视图的元数据，以及（未指定单个数据库时）已删除的数据库。一旦清理完成，便无法再通过 [`UNDROP TABLE`](../00-ddl/01-table/21-ddl-undrop-table.md) 或 [`UNDROP DATABASE`](../00-ddl/00-database/undrop-database.md) 恢复。

清理前可使用 [`SHOW DROP TABLES`](../00-ddl/01-table/show-drop-tables.md) 查看库中待清理的已删除表；如需清理在线表的历史快照，请使用 [`VACUUM TABLE`](09-vacuum-table.md)。

## 语法

```sql
VACUUM DROPPED OBJECTS [ FROM <database> ]
```

| 参数 | 说明 |
|------|------|
| `FROM <database>` | 仅清理当前 Catalog 下指定数据库中的已删除对象（需要该数据库的 `SUPER` 权限）。省略时扫描当前 Catalog 下的所有数据库（含已删除的数据库，需要全局 `SUPER` 权限）。 |

该命令不返回结果集。

## 保留期

已删除对象在超过 `data_retention_time_in_days`（默认 `1` 天）后才会被永久清理：

```sql
SET data_retention_time_in_days = 2;
```

## 示例

```sql
-- 清理指定数据库下已过保留期的已删除对象
VACUUM DROPPED OBJECTS FROM default;

-- 清理当前 Catalog 所有数据库下已过保留期的已删除对象
VACUUM DROPPED OBJECTS;
```
