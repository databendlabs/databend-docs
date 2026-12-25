---
title: FUSE_ENCODING
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新: v1.2.162"/>

返回表中指定列的存储与编码详情，包括存储格式、数据块路径、压缩前后大小以及 Parquet 编码层级。

## 语法

```sql
FUSE_ENCODING('<database_name>'[, '<table_name>'[, '<column_name>']])
```

省略 `<column_name>` 可查看表中的所有列；同时省略 `<table_name>` 和 `<column_name>` 可查看数据库中的所有表。

该函数返回包含以下列的结果集：

| 列名              | 数据类型         | 说明                                          |
|-------------------|------------------|-----------------------------------------------|
| TABLE_NAME        | String           | 表名。                                        |
| STORAGE_FORMAT    | String           | 数据块的存储格式（例如 `Parquet`）。          |
| BLOCK_LOCATION    | String           | 数据块的存储路径。                            |
| COLUMN_NAME       | String           | 列名。                                        |
| COLUMN_TYPE       | String           | 列的数据类型。                                |
| VALIDITY_SIZE     | Nullable(UInt32) | 用于记录空值的有效性位图大小（如有）。        |
| COMPRESSED_SIZE   | UInt32           | 列数据压缩后的大小（字节）。                  |
| UNCOMPRESSED_SIZE | UInt32           | 列数据压缩前的大小（字节）。                  |
| LEVEL_ONE         | String           | 应用于该列的一级 Parquet 编码方式。           |
| LEVEL_TWO         | Nullable(String) | 应用于该列的二级 Parquet 编码方式（如有）。   |

## 示例

```sql
-- 创建一个使用 LZ4 压缩的标准 Parquet 表
CREATE TABLE t(c INT) COMPRESSION = 'lz4';

-- 向表中插入连续整数
INSERT INTO t SELECT number FROM numbers(2048);

-- 查看表 't' 中列 'c' 的编码信息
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