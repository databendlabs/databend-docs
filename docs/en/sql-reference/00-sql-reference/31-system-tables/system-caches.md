---
title: system.caches
---

import FunctionDescription from '@site/src/components/FunctionDescription';

An overview of various caches managed in Databend, including usage and hit rate statistics.

## Columns

| Column    | Description                                         |
|-----------|-----------------------------------------------------|
| node      | The node name                                       |
| name      | Cache name                                          |
| num_items | Number of cached entries                            |
| size      | Size of cached entries in bytes                     |
| capacity  | Maximum capacity in bytes (`NULL` if pool-managed)  |
| unit      | Unit of `size` and `capacity` (`bytes`)             |
| access    | Total number of cache accesses                      |
| hit       | Number of cache hits                                |
| miss      | Number of cache misses                              |

## Cache List

| Cache Name                                   | Cached Object                                      | Unit  | Notes |
|----------------------------------------------|----------------------------------------------------|-------|-------|
| memory_cache_table_snapshot                  | Table snapshot                                     | bytes | Enabled by default; default capacity is usually sufficient |
| memory_cache_table_statistics                | Table statistics                                   | bytes | |
| memory_cache_compact_segment_info            | Compressed table segment metadata                  | bytes | |
| memory_cache_segment_statistics              | Segment-level statistics                           | bytes | |
| memory_cache_column_oriented_segment_info    | Column-oriented segment metadata                   | bytes | |
| memory_cache_bloom_index_filter              | Bloom filter data                                  | bytes | One entry per column per block. Monitor hit rate for point-lookup workloads. |
| memory_cache_bloom_index_file_meta_data      | Bloom filter metadata                              | bytes | Monitor hit rate for point-lookup workloads. |
| memory_cache_vector_index_file_meta_data     | Vector index metadata                              | bytes | |
| memory_cache_vector_index_file               | Vector index data                                  | bytes | |
| memory_cache_spatial_index_file_meta_data    | Spatial index metadata                             | bytes | |
| memory_cache_spatial_index_file              | Spatial index data                                 | bytes | |
| memory_cache_virtual_column_file_meta_data   | Virtual column file metadata                       | bytes | |
| memory_cache_prune_partitions                | Partition pruning cache                            | bytes | Enabled by default. Set capacity to `0` to bypass when testing pruning. |
| memory_cache_parquet_meta_data               | Parquet file metadata                              | bytes | Used by Parquet-based sources |
| memory_cache_iceberg_table                   | Iceberg table metadata                             | bytes | |

<h2 id="disk-cache-statistics">Disk Cache Statistics</h2>

<FunctionDescription description="Introduced or updated: Unreleased"/>

When the [unified disk cache](/guides/self-hosted/references/node-config/query-config#unified-disk-cache) is enabled, `disk_cache_*` rows report on-disk byte usage per cache type (`capacity` is `NULL` because disk capacity is managed at the pool level).

```sql
SELECT node, name, num_items, size, capacity, access, hit
FROM system.caches
WHERE name LIKE 'disk_cache_%';
```

See [Runtime Controls](/sql/sql-functions/table-functions/set-cache-capacity#disk-cache-controls) to adjust disk cache targets at runtime.

## Example

```sql
SELECT * FROM system.caches;
```

Check utilization and hit rate for all caches:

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
