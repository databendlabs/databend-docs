---
title: REFRESH INVERTED INDEX
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.405"/>

Databend 在默认 `SYNC` 模式下会随新数据写入自动构建倒排索引。对于创建索引前已存在的历史数据块，使用 `REFRESH INVERTED INDEX` 增量补建索引文件，无需重写原始基线 Parquet 文件。

## 语法

```sql
REFRESH INVERTED INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `<index_name>` | 要刷新的倒排索引名称。 |
| `LIMIT <n>` | 可选，限制单次运行最多回填的未建索引**数据块（Block）**数量；省略时处理全部剩余块。 |
| **返回值（`refreshed_blocks`）** | 返回单行 `UInt64`，表示本次刷新的数据块数。已建索引的块会自动跳过；全部回填完成后返回 `0`。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 刷新目标表上的倒排索引（全局 `SUPER` 权限同样可用）。 |

## 示例

```sql
CREATE TABLE IF NOT EXISTS customer_feedback (id INT, body STRING);
INSERT INTO customer_feedback VALUES
  (1, 'Great coffee beans'),
  (2, 'Needs fresh roasting');

-- 在已有数据的表上创建倒排索引
CREATE INVERTED INDEX customer_feedback_idx ON customer_feedback(body);

-- 回填历史数据块（大表可配合 LIMIT <n> 分批执行，直至 refreshed_blocks 返回 0）
REFRESH INVERTED INDEX customer_feedback_idx ON customer_feedback LIMIT 1000;
```
