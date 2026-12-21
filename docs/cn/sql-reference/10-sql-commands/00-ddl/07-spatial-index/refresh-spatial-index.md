---
title: REFRESH SPATIAL INDEX
sidebar_position: 2
---

Databend 在默认 `SYNC` 模式下会随新数据写入自动构建空间索引。对于创建索引前已存在的历史数据块，使用 `REFRESH SPATIAL INDEX` 增量补建索引文件，无需重写原始基线 Parquet 文件。

## 语法

```sql
REFRESH SPATIAL INDEX <index_name>
ON [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `<index_name>` | 要刷新的空间索引名称。 |
| `LIMIT <n>` | 可选，限制单次运行最多回填的未建索引**数据块（Block）**数量；省略时处理全部剩余块。 |
| **返回值（`refreshed_blocks`）** | 返回单行 `UInt64`，表示本次刷新的数据块数。已建索引的块会自动跳过；全部回填完成后返回 `0`。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `ALTER` | Table | 刷新目标表上的空间索引（全局 `SUPER` 权限同样可用）。 |

## 示例

```sql
CREATE TABLE IF NOT EXISTS stores (
  store_id INT,
  location GEOMETRY
) ENGINE = FUSE;

INSERT INTO stores VALUES
  (1, TO_GEOMETRY('POINT(10 10)')),
  (2, TO_GEOMETRY('POINT(20 20)'));

-- 在已有数据的表上创建空间索引
CREATE SPATIAL INDEX stores_location_idx ON stores(location);

-- 回填历史数据块（大表可配合 LIMIT <n> 分批执行，直至 refreshed_blocks 返回 0）
REFRESH SPATIAL INDEX stores_location_idx ON stores LIMIT 1000;
```
