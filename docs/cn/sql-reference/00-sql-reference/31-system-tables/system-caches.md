---
title: system.caches
---

import FunctionDescription from '@site/src/components/FunctionDescription';

Databend 中各类缓存的概览，包含使用量和命中率统计信息。

## 列说明

| 列名      | 说明                                         |
|-----------|----------------------------------------------|
| node      | 节点名称                                     |
| name      | 缓存名称                                     |
| num_items | 已缓存的条目数量                             |
| size      | 已缓存条目的大小（字节）                     |
| capacity  | 容量上限（字节；由磁盘池统一管理时为 `NULL`）|
| unit      | `size` 和 `capacity` 的单位（`bytes`）       |
| access    | 缓存访问总次数                               |
| hit       | 命中次数                                     |
| miss      | 未命中次数                                   |

## 缓存列表

| 缓存名称                                     | 缓存对象                                           | 单位  | 备注 |
|----------------------------------------------|----------------------------------------------------|-------|------|
| memory_cache_table_snapshot                  | Table snapshot                                     | bytes | 默认开启，默认容量通常够用 |
| memory_cache_table_statistics                | 表统计信息                                         | bytes | |
| memory_cache_compact_segment_info            | 压缩形式的 Table Segment 元数据                    | bytes | |
| memory_cache_segment_statistics              | Segment 级别统计信息                               | bytes | |
| memory_cache_column_oriented_segment_info    | 列式 Segment 元数据                                | bytes | |
| memory_cache_bloom_index_filter              | 布隆过滤器数据                                     | bytes | 每个 block 中每列对应一个条目。点查场景建议关注命中率。 |
| memory_cache_bloom_index_file_meta_data      | 布隆过滤器元数据                                   | bytes | 点查场景建议关注命中率。 |
| memory_cache_vector_index_file_meta_data     | 向量索引元数据                                     | bytes | |
| memory_cache_vector_index_file               | 向量索引数据                                       | bytes | |
| memory_cache_spatial_index_file_meta_data    | 空间索引元数据                                     | bytes | |
| memory_cache_spatial_index_file              | 空间索引数据                                       | bytes | |
| memory_cache_virtual_column_file_meta_data   | 虚拟列文件元数据                                   | bytes | |
| memory_cache_prune_partitions                | Partition pruning 缓存                             | bytes | 默认开启。测试 pruning 效果时可将容量设为 `0` 以绕过缓存。 |
| memory_cache_parquet_meta_data               | Parquet 文件元数据                                 | bytes | 基于 Parquet 的数据源使用 |
| memory_cache_iceberg_table                   | Iceberg 表元数据                                   | bytes | |

<h2 id="disk-cache-statistics">磁盘缓存统计</h2>

<FunctionDescription description="Introduced or updated: Unreleased"/>

启用[统一磁盘缓存](/guides/self-hosted/references/node-config/query-config#unified-disk-cache)后，`disk_cache_*` 行按缓存类型统计磁盘字节占用（磁盘容量按池管理，因此各类型行的 `capacity` 为 `NULL`）。

```sql
SELECT node, name, num_items, size, capacity, access, hit
FROM system.caches
WHERE name LIKE 'disk_cache_%';
```

如需在运行时调整磁盘缓存配置，请参阅[磁盘缓存控制](/sql/sql-functions/table-functions/set-cache-capacity#disk-cache-controls)。

## 示例

```sql
SELECT * FROM system.caches;
```

查看所有缓存的使用率和命中率：

```sql
SELECT
    node,
    name,
    capacity,
    if(capacity IS NULL OR capacity = 0, NULL, size / capacity) AS utilization,
    if(access = 0, 0, hit / access)  AS hit_rate,
    if(access = 0, 0, miss / access) AS miss_rate,
    num_items,
    size,
    unit,
    access,
    hit,
    miss
FROM system.caches;
```
