---
title: ALTER STORED COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

在已有表上新增、原地转换或删除 `STORED` 存储计算列。

在默认的 Parquet Fuse 表（行导向 Segment）上，新增 `STORED` 列是**纯元数据秒级（`0`-IO）**操作——未回填的历史块在读取时自动按需计算表达式，后续新写入直接落盘该列，并通过 [`REFRESH STORED COLUMN`](refresh-stored-column.md) 将历史块增量物化为旁路列组文件，无需重写原始基线 Parquet 文件。

## 语法

```sql
-- 新增 STORED 计算列（Parquet Fuse 表上为 0-IO 纯元数据操作）
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  ADD [ COLUMN ] <col_name> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED [ FIRST | AFTER <existing_col> ]

-- 将已全量物化的 STORED 列原地转为普通可写列
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  MODIFY [ COLUMN ] <col_name> DROP STORED

-- 删除 STORED 列
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  DROP [ COLUMN ] <col_name>
```

## 行为与前置条件

| 操作 | 行为与前置条件 |
|------|----------------|
| `ADD COLUMN ... STORED` | Parquet Fuse 表上为纯元数据秒级操作（非 Parquet 或 `column_oriented` 表仍会在加列时重写数据）。未物化块在读时自动回退计算，新 `INSERT`、`UPDATE`、`MERGE` 块原生直接物化该列。 |
| [`REFRESH STORED COLUMN`](refresh-stored-column.md) | 增量回填未物化数据块（支持 `WHERE` 与 `LIMIT`）。全表块物化完成后自动启用[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)。 |
| `MODIFY COLUMN ... DROP STORED` | 纯元数据原地转为普通可写列；要求该列所有数据块已完成物化（先执行 `REFRESH STORED COLUMN`），且表未开启 `CHANGE_TRACKING = true`。 |
| 二级索引与 `column_oriented` | 对新增 `STORED` 列执行 `REFRESH <TYPE> INDEX` 前须先完成 `REFRESH STORED COLUMN`；切换 `segment_format = 'column_oriented'` 前须完成物化并执行 `OPTIMIZE TABLE ... COMPACT`。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 在目标表上新增、转换或删除 `STORED` 计算列。 |

## 示例

```sql
-- 1. 0-IO 秒级新增 STORED 计算列（立即可查）
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 2. 增量回填历史数据块，不重写原始基线 Parquet 文件
REFRESH STORED COLUMN user_tier ON events;

-- 3. 可选：全表物化完成后原地转为普通可写列
ALTER TABLE events MODIFY COLUMN user_tier DROP STORED;
```
