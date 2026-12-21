---
title: REFRESH VIRTUAL COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

<EEFeature featureName='VIRTUAL COLUMN'/>

Databend 会为新写入的 `VARIANT` 数据自动构建虚拟列旁路文件（`_vb_v2`，自 v1.2.832 起默认启用）。对于开启 `enable_virtual_column = true` 之前写入的历史数据块，可使用 `REFRESH VIRTUAL COLUMN` 增量补建旁路文件，无需重写原始基线 Parquet 文件。

## 语法

```sql
REFRESH VIRTUAL COLUMN
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ WHERE { segment_location = '<path>' | block_location = '<path>' } ]
[ LIMIT <n> ]
[ OVERWRITE ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `WHERE ...` | 可选，按等值条件定向刷新指定元数据路径（`segment_location = '<path>'` 或 `block_location = '<path>'`）。 |
| `LIMIT <n>` | 可选，限制单次运行最多回填的未物化**数据块（Block）**数量；省略时处理全部剩余块。 |
| `OVERWRITE` | 强制重新构建已有虚拟列旁路文件的数据块。 |
| **返回值（`refreshed_blocks`）** | 返回单行 `UInt64`，表示本次刷新的数据块数。已刷新的数据块（包括不含可提取子路径的 `VARIANT` 块）会自动跳过；全部回填完成后返回 `0`。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `SUPER` | Table | 刷新目标表上的虚拟列旁路文件。 |

## 示例

```sql
CREATE TABLE events (id INT, payload VARIANT);

INSERT INTO events VALUES
  (1, '{"id": 1, "service": "databend"}'),
  (2, '{"id": 2, "service": "search"}');

-- 回填虚拟列（大表可配合 LIMIT <n> 分批执行，直至 refreshed_blocks 返回 0）
REFRESH VIRTUAL COLUMN ON events LIMIT 1000;

SHOW VIRTUAL COLUMNS WHERE table = 'events' AND database = 'default';
```
