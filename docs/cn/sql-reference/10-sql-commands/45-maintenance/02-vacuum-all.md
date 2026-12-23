---
title: VACUUM ALL
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VACUUM ALL'/>

用一条命令完成全租户对象存储空间回收，依次清理：

1. **过期的表历史版本**：当前 Catalog 所有非系统数据库内可写 Fuse 表中不再被引用的历史快照、Parquet 数据块、Virtual Column 侧车文件、二级索引及表统计信息。
2. **过期的已删除对象**：已超过保留期的删除表、视图与数据库。
3. **过期的临时文件**：查询落盘（Spill）文件（默认保留 `3` 天）与非活跃临时表会话残留。

在线表的当前数据不受任何影响；一旦清理完成，历史快照与已删除对象无法再通过 [`FLASHBACK TABLE`](../00-ddl/01-table/70-flashback-table.md) 或 [`UNDROP TABLE`](../00-ddl/01-table/21-ddl-undrop-table.md) 恢复。

## 语法

```sql
VACUUM ALL
```

需要全局 `SUPER` 权限，命令不返回结果集。

## 保留期规则

- **保留窗口**：表历史快照与已删除对象默认保留 `1` 天（由 `data_retention_time_in_days` 控制；若表上配置了非零 `data_retention_num_snapshots_to_keep`，则按指定快照数保留）。
- **快照标签保护**：未过期的[快照标签](../00-ddl/21-table-versioning/01-create-snapshot-tag.md)会保护其引用的快照及底层数据文件，直至标签过期或删除。

## 示例

```sql
-- 一键回收全租户所有已过保留期的存储文件
VACUUM ALL;

-- 推荐：配置每日凌晨低峰期定时任务自动执行
CREATE TASK IF NOT EXISTS daily_vacuum
  WAREHOUSE = 'default'
  SCHEDULE = USING CRON '0 0 3 * * *' 'UTC'
AS
  VACUUM ALL;

ALTER TASK daily_vacuum RESUME;
```

<DetailsWrap>

<details>
<summary>局部清理语法（仅针对单表、单库或临时文件）</summary>

日常集群运维直接使用 `VACUUM ALL` 即可。仅当只具备单表/单库级 `SUPER` 权限，或只需立即回收某一个目标时，按需使用以下局部命令：

| 局部命令 | 清理范围 | 所需权限 |
|----------|----------|----------|
| `VACUUM TABLE [<db>.]<table>` | 单张可写 Fuse 表的过期快照与索引/虚拟列侧车文件 | 表级 `SUPER` |
| `VACUUM VIRTUAL COLUMN FROM [<db>.]<table>` | 在 `enable_virtual_column = false` 时于元数据层卸载 `_vb_v2` 虚拟列旁路文件（`0` 基础块重写），并清理该表已过保留期的未引用虚拟列文件 | 表级 `SUPER` |
| `VACUUM TABLES [FROM <db>]` | 指定库（或当前 Catalog）内所有可写 Fuse 表的过期历史 | 库级 `SUPER`（省略 `FROM` 需全局 `SUPER`） |
| `VACUUM DROPPED OBJECTS [FROM <db>]` | 指定库（或当前 Catalog）内已过保留期的删除库表 | 库级 `SUPER`（省略 `FROM` 需全局 `SUPER`） |
| `VACUUM TEMPORARY FILES [RETAIN <n> {DAYS \| SECONDS}] [LIMIT <n>]` | 仅清理查询落盘文件与非活跃临时表会话 | 全局 `SUPER` |

</details>

</DetailsWrap>
