---
title: VACUUM TABLE
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VACUUM TABLE'/>

永久清理可写 FUSE 表中已过保留期的历史快照及其不再被引用的文件以回收对象存储空间。清理范围涵盖未引用的 Segment、Parquet 数据块、Virtual Column 侧车文件（`_vb_v2` 及旧版 `_vb`）、二级索引（Bloom、倒排、向量、空间索引及已删除索引的遗留文件）和表统计信息文件（`_ts`）。表的当前在线数据不受影响。

另请参阅：[`VACUUM TABLES`](09-vacuum-tables.md)、[`VACUUM DROPPED OBJECTS`](09-vacuum-dropped-objects.md)、[`VACUUM ALL`](09-vacuum-all.md)。

## 语法

```sql
VACUUM TABLE [ <database>. ]<table>
```

- 省略 `<database>` 时默认使用当前数据库，并在当前 Catalog 中执行。
- 需要目标表上的 `SUPER` 权限，仅支持可写的 FUSE 表。
- 命令不返回结果集。

## 保留策略与快照标签保护

- **按时长或快照数保留**：清理遵循 `data_retention_time_in_days`（默认 `1` 天），若设置了非零的 `data_retention_num_snapshots_to_keep` 则按指定快照数量保留。历史快照一旦清理，便无法再通过 Time Travel（`AT`）查询或使用 [`FLASHBACK TABLE`](../00-ddl/01-table/70-flashback-table.md) 恢复。
- **快照标签保护**：凡被未过期[快照标签](../00-ddl/21-table-versioning/01-create-snapshot-tag.md)（包括未设置 `RETAIN` 的永久标签）引用的快照及其关联数据文件均受保护，不会被清理；已过期标签不再保护对应快照，并在清理过程中自动尝试移除。

```sql
-- 在当前会话中调整后续 VACUUM 操作的保留天数
SET data_retention_time_in_days = 2;
```

## 示例

```sql
CREATE OR REPLACE TABLE vacuum_example (id INT);
INSERT INTO vacuum_example VALUES (1), (2);
DELETE FROM vacuum_example WHERE id = 1;

-- 清理已过保留期的历史快照与附属文件
VACUUM TABLE vacuum_example;
```

文件合并（Compaction）与存储空间回收是两个独立步骤。可先执行 `OPTIMIZE TABLE` 合并碎片文件，待旧快照过保留期后通过 `VACUUM TABLE` 回收存储空间：

```sql
OPTIMIZE TABLE vacuum_example COMPACT;
VACUUM TABLE vacuum_example;
```
