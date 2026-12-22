---
title: Fuse Engine 表
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.955"/>

## 概述

Databend 使用 Fuse Engine 作为其默认存储引擎，提供类似于 Git 的数据管理系统，具有以下特点：

- **基于快照的架构**：可以查询和恢复任何时间点的数据，具有数据变更历史以进行恢复
- **高性能**：针对分析工作负载进行了优化，具有自动索引和 Bloom Filter
- **高效存储**：使用 Parquet 格式，具有高压缩率，可实现最佳存储效率
- **灵活配置**：可自定义压缩、索引和存储选项
- **数据维护**：自动数据保留、快照管理和变更跟踪功能

## 何时使用 Fuse Engine

适用于：

- **分析**：具有列式存储的 OLAP 查询
- **数仓**：大量历史数据
- **时间回溯**：访问历史数据版本
- **云存储**：针对对象存储进行了优化

## 语法

```sql
CREATE TABLE <table_name> (
  <column_definitions>
) [ENGINE = FUSE]
[PARTITION BY (<expr> [, <expr>, ...] )]
[CLUSTER BY (<expr> [, <expr>, ...] )]
[<Options>];
```

有关 `CREATE TABLE` 语法的更多详细信息，请参见 [CREATE TABLE](../../10-sql-commands/00-ddl/01-table/10-ddl-create-table.md)。

## 参数

以下是创建 Fuse Engine 表的主要参数：

#### `ENGINE`

- **描述：**
  如果未显式指定引擎，Databend 将自动默认使用 Fuse Engine 创建表，这等效于 `ENGINE = FUSE`。

---

#### `PARTITION BY`

- **描述：**
  使用一个或多个确定性表达式对数据进行物理隔离，并支持分区级裁剪。每个表达式只能引用一个源列。有关分区策略和示例，请参见 [Fuse 表分区](/guides/query/acceleration/partition-by)。

---

#### `CLUSTER BY`

- **描述：**
  指定由多个表达式组成的数据的排序方法。有关更多信息，请参见 [Cluster Key](/guides/query/acceleration/cluster-key)。

---

#### `<Options>`

- **描述：**
  Fuse Engine 提供了各种选项（不区分大小写），允许您自定义表的属性。
  - 有关详细信息，请参见 [Fuse Engine Options](#fuse-engine-options)。
  - 使用空格分隔多个选项。
  - 使用 [ALTER TABLE](../../10-sql-commands/00-ddl/01-table/90-alter-table.md#fuse-引擎选项) 修改表的选项。
  - 使用 [SHOW CREATE TABLE](../../10-sql-commands/00-ddl/01-table/show-create-table.md) 显示表的选项。

---

## Fuse Engine 选项

以下是可用的 Fuse Engine 选项，按其用途分组：

---

### `compression`

- **语法：**
  `compression = '<compression>'`
- **描述：**
  指定引擎的压缩方法。压缩选项包括 lz4、zstd、snappy 或 none。压缩方法在对象存储中默认为 zstd，在文件系统 (fs) 存储中默认为 lz4。

---

### `s3_storage_class`

- **语法：**
  `s3_storage_class = 'standard' | 'intelligent_tiering'`
- **描述：**
  为非临时外部 Fuse 表后续写入的数据指定 S3 存储类别，取值不区分大小写。S3 或 S3 兼容服务必须支持所选类别。内部表和临时表不接受此选项。

  配置步骤、数据库默认值和示例请参阅[选择 S3 存储类别](/guides/data-management/external-tables#s3-storage-class)。

---

### `snapshot_loc`

- **语法：**
  `snapshot_loc = '<snapshot_loc>'`
- **描述：**
  以字符串格式指定位置参数，允许轻松共享表而无需复制数据。

---

### `block_size_threshold`

- **语法：**
  `block_size_threshold = <n>`
- **描述：**
  指定最大块大小（以字节为单位）。默认为 104,857,600 字节。

---

### `block_per_segment`

- **语法：**
  `block_per_segment = <n>`
- **描述：**
  指定一个段中的最大块数。默认为 1,000。

---

### `row_per_block`

- **语法：**
  `row_per_block = <n>`
- **描述：**
  指定文件中的最大行数。默认为 1,000,000。

---

### `write_distribution_mode`

- **语法：**
  `write_distribution_mode = 'none' | 'hash'`
- **描述：**
  控制分区表在写入前是否按计算后的分区键归并数据。默认值 `none` 保留原有 Writer 分布。`hash` 模式要求定义 `PARTITION BY`，并有助于减少小 Block 碎片。

  哈希布局不保证集群内每个分区只有一个 Writer。支持的写入操作请参阅[哈希分布式写入](/guides/query/acceleration/partition-by#hash-distributed-writes)。

  **示例：**
  ```sql
  CREATE TABLE customer_events (
      customer_id BIGINT,
      event_time TIMESTAMP
  )
  PARTITION BY (BUCKET(32, customer_id))
  WRITE_DISTRIBUTION_MODE = 'hash';
  ```

  使用建议参见 [Fuse 表分区](/guides/query/acceleration/partition-by#hash-distributed-writes)。

---

### `bloom_index_columns`

- **语法：**
  `bloom_index_columns = '<column> [, <column> ...]'`
- **描述：**
  指定要用于 Bloom Index 的列。这些列的数据类型可以是 Map、Number、String、Date 或 Timestamp。如果未指定任何特定列，则默认情况下会在所有受支持的列上创建 Bloom Index。 `bloom_index_columns=''` 禁用 Bloom Index。

---

### `bloom_index_type`

- **语法：**
  `bloom_index_type = 'xor8' | 'binary_fuse32'`
- **描述：**
  指定 Bloom Index 使用的过滤器算法类型。默认为 `xor8`。对于有大量点查（point lookup）的表，推荐使用 `binary_fuse32`，它具有更低的误判率，但索引体积约为 `xor8` 的 4 倍。

  注意：`ALTER TABLE ... SET OPTIONS(bloom_index_type = ...)` 只影响新写入的数据和重建的 Bloom Index，已有的 `xor8` 格式索引文件与新的 `binary_fuse32` 索引文件可以在同一张表中共存。

  **示例：**
  ```sql
  -- 建表时指定 bloom_index_type
  CREATE TABLE t (a INT) bloom_index_type = 'binary_fuse32';

  -- 修改已有表的 bloom_index_type（只影响后续写入）
  ALTER TABLE t SET OPTIONS(bloom_index_type = 'binary_fuse32');

  -- 改回 xor8
  ALTER TABLE t SET OPTIONS(bloom_index_type = 'xor8');
  ```

---

### `change_tracking`

- **语法：**
  `change_tracking = True / False`
- **描述：**
  将此选项设置为 `True` 可启用表的变更跟踪。在受支持的可写原生 FUSE 源表上创建 stream 或物化视图时，会自动启用此选项。变更跟踪会记录额外的隐藏元数据，并给数据修改操作增加维护开销。更多信息，请参见[通过 Stream 跟踪和转换数据](/guides/pipelines/streams)。

  删除 stream 或物化视图不会关闭此选项。如果任何 stream、物化视图或 `CHANGES` 查询仍需要 tracking，请保持该选项开启。确认没有消费者需要 tracking 后，可手动关闭：

  ```sql
  ALTER TABLE t SET OPTIONS(change_tracking = false);
  ```

  对于基于共享表的 stream，必须由 provider 开启 tracking，consumer 不会修改 provider 的表选项。请参见[共享表上的 Stream](/guides/data-management/data-sharing#streams-on-shared-tables)。

---

### `data_retention_period_in_hours`

- **语法：**
  `data_retention_period_in_hours = <n>`
- **描述：**
  指定保留表数据的小时数。最小值为 1 小时。最大值由 [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 配置文件中的 `data_retention_time_in_days_max` 设置定义，如果未指定，则默认为 2,160 小时（90 天 x 24 小时）。

---

### `data_retention_num_snapshots_to_keep`

- **语法：**
  `data_retention_num_snapshots_to_keep = <n>`
- **描述：**
  指定执行 [`VACUUM TABLE`](../../10-sql-commands/50-administration-cmds/09-vacuum-table.md) 或 [`VACUUM ALL`](../../10-sql-commands/50-administration-cmds/09-vacuum-all.md) 时保留的最新快照数量。支持全局或表级配置，表级选项优先于同名会话或全局设置。设为非零值时优先于 `data_retention_time_in_days`；设为 `0`（默认值）时按保留时长清理。

  **示例：**

  ```sql
  -- 建表时设置执行 VACUUM 保留最新 10 个快照
  CREATE OR REPLACE TABLE events (id INT)
    data_retention_num_snapshots_to_keep = 10;

  -- 修改现有表的快照保留数量
  ALTER TABLE events SET OPTIONS(data_retention_num_snapshots_to_keep = 5);
  ```

---

### `enable_schema_evolution`

- **语法：**
  `enable_schema_evolution = True / False`
- **描述：**
  控制表在 `COPY INTO` 操作中是否可以自动演进结构。启用后（设置为 `True`），当加载的 Parquet 文件结构包含目标表中不存在的列时，Databend 会自动将这些缺失的列添加到表中。已有行的缺失值将用 `NULL` 填充。更多信息请参阅 [Schema Evolution](/guides/load-data/schema-evolution#schema-evolution)。

  **示例：**

  ```sql
  -- 为现有表启用 Schema Evolution
  ALTER TABLE invoices SET OPTIONS(ENABLE_SCHEMA_EVOLUTION = true);

  -- 创建新表时启用 Schema Evolution
  CREATE OR REPLACE TABLE invoices (order_id INT) ENABLE_SCHEMA_EVOLUTION = true;
  ```

---
