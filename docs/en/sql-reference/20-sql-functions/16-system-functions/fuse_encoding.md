---
title: FUSE_ENCODING
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.162"/>

Returns storage and encoding details for a column in a table, including its storage format, block location, compressed and uncompressed sizes, and Parquet encoding levels.

## Syntax

```sql
FUSE_ENCODING('<database_name>'[, '<table_name>'[, '<column_name>']])
```

Omit `<column_name>` to inspect all columns in the table, or omit both `<table_name>` and `<column_name>` to inspect all tables in the database.

The function returns a result set with the following columns:

| Column            | Data Type        | Description                                                                                         |
|-------------------|------------------|-----------------------------------------------------------------------------------------------------|
| TABLE_NAME        | String           | The name of the table.                                                                              |
| STORAGE_FORMAT    | String           | The storage format of the data block (for example, `Parquet`).                                      |
| BLOCK_LOCATION    | String           | The storage path of the data block.                                                                 |
| COLUMN_NAME       | String           | The name of the column.                                                                             |
| COLUMN_TYPE       | String           | The data type of the column.                                                                        |
| VALIDITY_SIZE     | Nullable(UInt32) | The size of the null-tracking validity bitmap, if present.                                          |
| COMPRESSED_SIZE   | UInt32           | The size of the column data after compression, in bytes.                                            |
| UNCOMPRESSED_SIZE | UInt32           | The size of the column data before compression, in bytes.                                           |
| LEVEL_ONE         | String           | The primary Parquet encoding applied to the column.                                                 |
| LEVEL_TWO         | Nullable(String) | The secondary Parquet encoding applied to the column, if any.                                       |

## Examples

```sql
-- Create a standard Parquet table with LZ4 compression
CREATE TABLE t(c INT) COMPRESSION = 'lz4';

-- Insert sequential integers into the table
INSERT INTO t SELECT number FROM numbers(2048);

-- Inspect the encoding for column 'c' in table 't'
SELECT
    table_name,
    storage_format,
    column_name,
    column_type,
    compressed_size,
    uncompressed_size,
    level_one,
    level_two
FROM FUSE_ENCODING('default', 't', 'c');

table_name|storage_format|column_name|column_type|compressed_size|uncompressed_size|level_one|level_two|
----------+--------------+-----------+-----------+---------------+-----------------+---------+---------+
t         |Parquet       |c          |Int32      |           1689|             8192|Plain    |NULL     |
```