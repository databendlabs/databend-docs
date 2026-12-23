---
title: ALTER STORED COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='COMPUTED COLUMN'/>

在已有表上新增、转为普通列或删除 `STORED` 存储计算列。

新增 `STORED` 列会立即生效，无需重写存量数据：加列后查询即可正常访问（未回填的历史数据在读取时实时计算），新写入的数据会自动落盘该列，存量历史数据可通过 [`REFRESH STORED COLUMN`](refresh-stored-column.md) 在线回填。

## 语法

```sql
-- 新增 STORED 计算列
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  ADD [ COLUMN ] <col_name> <data_type> [ NOT NULL | NULL ] AS ( <expr> ) STORED [ FIRST | AFTER <existing_col> ]

-- 将已完成回填的 STORED 列转为普通可写列
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  MODIFY [ COLUMN ] <col_name> DROP STORED

-- 删除 STORED 列
ALTER TABLE [ IF EXISTS ] [ <database>. ]<table_name>
  DROP [ COLUMN ] <col_name>
```

## 使用说明

| 操作 | 说明 |
|------|------|
| `ADD COLUMN ... STORED` | 加列立即完成；未回填的历史数据在读取时按表达式计算，后续 `INSERT`、`COPY INTO`、`UPDATE`、`MERGE` 新数据直接写入该列。 |
| [`REFRESH STORED COLUMN`](refresh-stored-column.md) | 在线分批回填历史数据（支持 `WHERE` 与 `LIMIT`）。全表回填完成后，[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)自动生效，也可继续对该列执行 `REFRESH <TYPE> INDEX`。 |
| `MODIFY COLUMN ... DROP STORED` | 将已完成历史回填的 `STORED` 列原地转为普通可写列。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 在目标表上新增、转换或删除 `STORED` 计算列。 |

## 示例

```sql
-- 1. 在线新增 STORED 计算列（立即生效）
ALTER TABLE events
ADD COLUMN user_tier VARCHAR AS (payload['user']['tier']::VARCHAR) STORED;

-- 2. 在线回填历史数据，无需重写原表数据
REFRESH STORED COLUMN user_tier ON events;

-- 3. 可选：回填完成后将其转为普通可写列
ALTER TABLE events MODIFY COLUMN user_tier DROP STORED;
```
