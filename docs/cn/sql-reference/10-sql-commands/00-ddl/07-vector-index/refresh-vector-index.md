---
title: REFRESH VECTOR INDEX
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

Databend 会使用当前索引定义为新写入的数据自动构建向量索引。对于创建索引前已存在的历史数据块，或索引定义/格式升级后的旧数据块，可使用 `REFRESH VECTOR INDEX` 增量构建当前版本向量索引文件，无需重写原始基线 Parquet 文件。

## 语法

```sql
REFRESH VECTOR INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `<index_name>` | 要刷新的向量索引名称。 |
| `LIMIT <n>` | 可选，限制单次运行最多回填的未建索引或旧格式**数据块（Block）**数量；省略时处理全部剩余块。 |
| **返回值（`refreshed_blocks`）** | 返回单行 `UInt64`，表示本次刷新的数据块数。已匹配当前索引定义与 bundle 格式的块会自动跳过；全部完成后返回 `0`。 |

:::note
在已有数据的表上新建向量索引、替换索引定义（如启用 [`refine = true`](create-vector-index.md#fp16-refinement)），或为仅有 v1.2.957 之前旧格式文件的块升级当前格式 bundle 时，均可通过 `REFRESH VECTOR INDEX` 完成增量刷新。旧格式索引文件对历史快照保持可读，待保留快照不再引用后由 `VACUUM TABLE` 回收。
:::

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 刷新目标表上的向量索引（全局 `SUPER` 权限同样可用）。 |

## 示例

```sql
CREATE TABLE products (
  id INT,
  name VARCHAR,
  embedding VECTOR(4)
) ENGINE = FUSE;

INSERT INTO products VALUES
  (1, 'Product A', [0.1, 0.2, 0.3, 0.4]),
  (2, 'Product B', [0.5, 0.6, 0.7, 0.8]),
  (3, 'Product C', [0.9, 1.0, 1.1, 1.2]);

-- 在已有数据的表上创建向量索引
CREATE VECTOR INDEX idx_embedding ON products(embedding) distance = 'cosine';

-- 回填历史数据块（大表可配合 LIMIT <n> 分批执行，直至 refreshed_blocks 返回 0）
REFRESH VECTOR INDEX idx_embedding ON products LIMIT 1000;
```
