---
title: VACUUM 空间回收
sidebar_label: VACUUM 空间回收
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='Storage Vacuum'/>

删除行或删除表不会立即释放底层对象存储，数据会保留至 `data_retention_time_in_days`（默认 `1` 天）届满。使用 `VACUUM` 命令永久清理过期的表历史快照、已删除对象与临时落盘文件。

## 1. 选择清理范围 {/* #vacuum */}

| 命令 | 清理范围 | 所需权限 |
|------|----------|----------|
| [`VACUUM TABLE <db.tbl>`](/sql/sql-commands/administration-cmds/vacuum-table) | 单个可写 Fuse 表的过期快照、数据块、Virtual Column、索引与统计信息文件 | 表级 `SUPER` |
| [`VACUUM TABLES [FROM <db>]`](/sql/sql-commands/administration-cmds/vacuum-tables) | 指定数据库（或当前目录全部非系统库）中表的过期历史 | 库级 `SUPER`（不带 `FROM` 需全局 `SUPER`） |
| [`VACUUM DROPPED OBJECTS [FROM <db>]`](/sql/sql-commands/administration-cmds/vacuum-dropped-objects) | 过期的已删除表与数据库（清理后不可再 `UNDROP`） | 库级 `SUPER`（不带 `FROM` 需全局 `SUPER`） |
| [`VACUUM TEMPORARY FILES [RETAIN <n> DAYS]`](/sql/sql-commands/administration-cmds/vacuum-temp-files) | 租户临时落盘文件（默认保留 3 天）与非活跃临时表会话 | 全局 `SUPER` |
| [`VACUUM ALL`](/sql/sql-commands/administration-cmds/vacuum-all) | 依次执行表历史、已删除对象和临时文件清理 | 全局 `SUPER` |

## 2. 执行回收与保留期控制

```sql
-- 调整历史快照保留天数
SET data_retention_time_in_days = 2;

-- 先合并小数据块，再清理单表过期历史文件
OPTIMIZE TABLE default.orders COMPACT;
VACUUM TABLE default.orders;

-- 清理指定数据库下已过期的删除对象
VACUUM DROPPED OBJECTS FROM default;

-- 自定义临时文件保留天数（默认 3 天）或一键执行全部清理步骤
VACUUM TEMPORARY FILES RETAIN 2 DAYS;
VACUUM ALL;
```

- **快照标签保护**：未过期的[快照标签（Snapshot Tag）](/sql/sql-commands/ddl/table-versioning/create-snapshot-tag)会保护关联快照不被 `VACUUM TABLE` 清理，直至标签过期或删除。
- **不可逆性**：经 `VACUUM` 清理后的历史快照与已删除对象无法再通过 `FLASHBACK` 或 `UNDROP` 恢复。
