---
title: Fuse Engine Tables
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.955"/>

## Overview

Databend uses the Fuse Engine as its default storage engine, providing a Git-like data management system with:

- **Snapshot-based Architecture**: Query and restore data at any point in time, with history of data changes for recovery
- **High Performance**: Optimized for analytical workloads with automatic indexing and bloom filters
- **Efficient Storage**: Uses Parquet format with high compression for optimal storage efficiency
- **Flexible Configuration**: Customizable compression, indexing, and storage options
- **Data Maintenance**: Automatic data retention, snapshot management, and change tracking capabilities

## When to Use Fuse Engine

Ideal for:
- **Analytics**: OLAP queries with columnar storage
- **Data Warehousing**: Large volumes of historical data
- **Time-Travel**: Access to historical data versions
- **Cloud Storage**: Optimized for object storage

## Syntax

```sql
CREATE TABLE <table_name> (
  <column_definitions>
) [ENGINE = FUSE]
[PARTITION BY (<expr> [, <expr>, ...] )]
[CLUSTER BY (<expr> [, <expr>, ...] )]
[<Options>];
```

For more details about the `CREATE TABLE` syntax, see [CREATE TABLE](../../10-sql-commands/00-ddl/01-table/10-ddl-create-table.md).

## Parameters

Below are the main parameters for creating a Fuse Engine table:

#### `ENGINE`
- **Description:**
  If an engine is not explicitly specified, Databend will automatically default to using the Fuse Engine to create tables, which is equivalent to `ENGINE = FUSE`.

---

#### `PARTITION BY`
- **Description:**
  Physically separates data using one or more deterministic expressions and enables partition-level pruning. Each expression must reference exactly one source column. For strategy selection and examples, see [Partitioning Fuse Tables](/guides/query/acceleration/partition-by).

---

#### `CLUSTER BY`
- **Description:**
  Specifies the sorting method for data that consists of multiple expressions. For more information, see [Cluster Key](/guides/query/acceleration/cluster-key).

---

#### `<Options>`
- **Description:**
  The Fuse Engine offers various options (case-insensitive) that allow you to customize the table's properties.
  - See [Fuse Engine Options](#fuse-engine-options) for details.
  - Separate multiple options with a space.
  - Use [ALTER TABLE](../../10-sql-commands/00-ddl/01-table/90-alter-table.md#fuse-engine-options) to modify a table's options.
  - Use [SHOW CREATE TABLE](../../10-sql-commands/00-ddl/01-table/show-create-table.md) to show a table's options.

---

## Fuse Engine Options

Below are the available Fuse Engine options, grouped by their purpose:

---

### `compression`
- **Syntax:**
  `compression = '<compression>'`
- **Description:**
  Specifies the compression method for the engine. Compression options include lz4, zstd, snappy, or none. The compression method defaults to zstd in object storage and lz4 in file system (fs) storage.

---

### `s3_storage_class`
- **Syntax:**
  `s3_storage_class = 'standard' | 'intelligent_tiering'`
- **Description:**
  Selects the S3 storage class for future writes to a non-temporary external Fuse table. Values are case-insensitive. The S3 or S3-compatible service must support the selected class. Internal tables and temporary tables reject this option.

  For setup, database defaults, and examples, see [Choose an S3 Storage Class](/guides/data-management/external-tables#s3-storage-class).

---

### `snapshot_loc`
- **Syntax:**
  `snapshot_loc = '<snapshot_loc>'`
- **Description:**
  Specifies a location parameter in string format, allowing easy sharing of a table without data copy.

---


### `block_size_threshold`
- **Syntax:**
  `block_size_threshold = <n>`
- **Description:**
  Specifies the maximum block size in bytes. Defaults to 104,857,600 bytes.

---

### `block_per_segment`
- **Syntax:**
  `block_per_segment = <n>`
- **Description:**
  Specifies the maximum number of blocks in a segment. Defaults to 1,000.

---

### `row_per_block`
- **Syntax:**
  `row_per_block = <n>`
- **Description:**
  Specifies the maximum number of rows in a file. Defaults to 1,000,000.

---

### `write_distribution_mode`
- **Syntax:**
  `write_distribution_mode = 'none' | 'hash'`
- **Description:**
  Controls whether a partitioned write groups rows by the evaluated partition key before writing. The default, `none`, keeps the existing writer distribution. The `hash` mode requires `PARTITION BY` and can reduce small-block fragmentation.

  Hash layout does not guarantee one writer per partition across the cluster. See [Hash-Distributed Writes](/guides/query/acceleration/partition-by#hash-distributed-writes) for supported write operations.

  **Example:**
  ```sql
  CREATE TABLE customer_events (
      customer_id BIGINT,
      event_time TIMESTAMP
  )
  PARTITION BY (BUCKET(32, customer_id))
  WRITE_DISTRIBUTION_MODE = 'hash';
  ```

  For guidance, see [Partitioning Fuse Tables](/guides/query/acceleration/partition-by#hash-distributed-writes).

---

### `bloom_index_columns`
- **Syntax:**
  `bloom_index_columns = '<column> [, <column> ...]'`
- **Description:**
  Specifies the columns to be used for the bloom index. The data type of these columns can be Map, Number, String, Date, or Timestamp. If no specific columns are specified, the bloom index is created by default on all supported columns. `bloom_index_columns=''` disables the bloom indexing.

---

### `bloom_index_type`
- **Syntax:**
  `bloom_index_type = 'xor8' | 'binary_fuse32'`
- **Description:**
  Specifies the filter algorithm used for the bloom index. Defaults to `xor8`. Use `binary_fuse32` for tables with heavy point-lookup workloads — it offers a lower false-positive rate at the cost of a larger index size (approximately 4x that of `xor8`).

  Note that `ALTER TABLE ... SET OPTIONS(bloom_index_type = ...)` only affects new writes and rebuilt bloom indexes. Existing `xor8` index files and new `binary_fuse32` index files can coexist in the same table.

  **Examples:**
  ```sql
  -- Set bloom_index_type at table creation
  CREATE TABLE t (a INT) bloom_index_type = 'binary_fuse32';

  -- Change bloom_index_type for an existing table (affects new writes only)
  ALTER TABLE t SET OPTIONS(bloom_index_type = 'binary_fuse32');

  -- Revert to xor8
  ALTER TABLE t SET OPTIONS(bloom_index_type = 'xor8');
  ```

---

### `change_tracking`
- **Syntax:**
  `change_tracking = True / False`
- **Description:**
  Setting this option to `True` enables change tracking for a table. Creating a stream or materialized view automatically enables this option on supported, writable native FUSE source tables. Tracking records additional hidden metadata for data changes and adds work to mutation operations. For more information, see [Tracking and Transforming Data via Streams](/guides/pipelines/streams).

  Dropping a stream or materialized view does not disable this option. Keep it enabled while any stream, materialized view, or `CHANGES` query needs it. After you confirm that no consumers need tracking, you can disable it manually:

  ```sql
  ALTER TABLE t SET OPTIONS(change_tracking = false);
  ```

  For a stream on a shared table, the provider must enable tracking. The consumer does not change the provider's table options. See [Streams on Shared Tables](/guides/data-management/data-sharing#streams-on-shared-tables).

---

### `data_retention_period_in_hours`
- **Syntax:**
  `data_retention_period_in_hours = <n>`
- **Description:**
  Specifies the number of hours to retain table data. The minimum value is 1 hour. The maximum value is defined by the `data_retention_time_in_days_max` setting in the [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) configuration file, or defaults to 2,160 hours (90 days x 24 hours) if not specified.

---

### `data_retention_num_snapshots_to_keep`
- **Syntax:**
  `data_retention_num_snapshots_to_keep = <n>`
- **Description:**
  Specifies how many recent snapshots [`VACUUM TABLE`](../../10-sql-commands/50-administration-cmds/09-vacuum-table.md) or [`VACUUM ALL`](../../10-sql-commands/50-administration-cmds/09-vacuum-all.md) retains. You can set this option globally or per table; a table-level option overrides the session or global setting. When nonzero, this option overrides `data_retention_time_in_days`. Set to `0` (default) to use time-based retention instead.

  **Examples:**
  ```sql
  -- Retain the 10 most recent snapshots when running VACUUM
  CREATE OR REPLACE TABLE events (id INT)
    data_retention_num_snapshots_to_keep = 10;

  -- Update snapshot retention on an existing table
  ALTER TABLE events SET OPTIONS(data_retention_num_snapshots_to_keep = 5);
  ```

---

### `enable_schema_evolution`
- **Syntax:**
  `enable_schema_evolution = True / False`
- **Description:**
  Controls whether the table schema can be automatically evolved during `COPY INTO` operations. When enabled (set to `True`), Databend automatically adds missing columns to the table when loading Parquet files whose schemas contain columns not present in the destination table. Missing values for existing rows are filled with `NULL`. For more information, see [Schema Evolution](/guides/load-data/schema-evolution#schema-evolution).

  **Examples:**
  ```sql
  -- Enable schema evolution for an existing table
  ALTER TABLE invoices SET OPTIONS(ENABLE_SCHEMA_EVOLUTION = true);

  -- Create a new table with schema evolution enabled
  CREATE OR REPLACE TABLE invoices (order_id INT) ENABLE_SCHEMA_EVOLUTION = true;
  ```

---
