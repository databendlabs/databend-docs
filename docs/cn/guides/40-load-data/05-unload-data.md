---
title: 数据导出
sidebar_label: 数据导出
---

import FunctionDescription from '@site/src/components/FunctionDescription';

使用 [`COPY INTO <location>`](/sql/sql-commands/dml/dml-copy-into-location) 将表或查询结果导出至 Stage 或外部对象存储，再通过预签名 URL 或客户端工具下载。

## 1. 导出数据到 Stage 或存储桶

```sql
CREATE STAGE IF NOT EXISTS export_stage;

-- 导出为 Parquet（分析场景推荐）
COPY INTO @export_stage/orders_parquet/
FROM orders
FILE_FORMAT = (TYPE = PARQUET)
DETAILED_OUTPUT = TRUE;

-- 将查询结果导出为 CSV / TSV / NDJSON
COPY INTO @export_stage/orders_csv/
FROM (SELECT order_id, status, amount FROM orders WHERE status = 'paid')
FILE_FORMAT = (TYPE = CSV FIELD_DELIMITER = ',' COMPRESSION = GZIP)
SINGLE = FALSE
MAX_FILE_SIZE = 134217728;

-- 或直接导出至自有 S3 存储桶
COPY INTO 's3://my-bucket/exports/orders/'
CONNECTION = (CONNECTION_NAME = 'my_s3_conn')
FROM orders
FILE_FORMAT = (TYPE = NDJSON);
```

支持导出格式：`PARQUET`、`CSV`、`TSV`、`NDJSON`。执行 `LIST @export_stage;` 可查看导出的文件路径与大小。

### CSV 输出兼容性 {/* #csv-output-compatibility */}

<FunctionDescription description="Introduced or updated: v1.2.967-nightly"/>

- 默认的 `QUOTE_STYLE = 'QUOTE_NOT_NULL'` 现在会为所有非 `NULL` 值加引号，包括数值、`BOOLEAN` 和非空 `BINARY`。旧版不会为数值加引号。
- 如果下游程序要求数值不带引号，请使用新增的 [`QUOTE_STYLE = 'QUOTE_NON_NUMERIC'`](/sql/sql-reference/file-format-options#csv-quote-style)。除非 CSV 格式要求加引号，否则此策略不会为整数、浮点数和 `DECIMAL` 加引号。TSV 输出不变。
- 所有策略都会对空 `STRING`、空 `BINARY` 及等于 `NULL_DISPLAY` 的非 NULL 值加引号。回载时请保持 `QUOTED_EMPTY_FIELD_AS = STRING` 和 `ALLOW_QUOTED_NULLS = false`，并与导出时的分隔符、引号字符、`NULL_DISPLAY` 和 `BINARY_FORMAT` 保持一致。

## 2. 下载导出的文件

### 方式一：生成临时预签名 URL（推荐）

通过 [`PRESIGN`](/sql/sql-commands/ddl/stage/presign) 生成带有效期的临时下载链接：

```sql
PRESIGN DOWNLOAD @export_stage/orders_parquet/<file_name> EXPIRE = 7200;
```

- 返回 `headers` 为 `{}` 时，可直接在浏览器打开或使用 cURL 下载：
  ```bash
  curl --fail --location --output orders.parquet '<presigned-url>'
  ```
- 返回 `headers` 非空时，请在 cURL 或 HTTP 客户端中通过 `--header '<name>: <value>'` 附带请求头。请勿公开分享或将预签名 URL 写入日志。

### 方式二：CLI、JDBC 或对象存储工具

| 方式 | 用法说明 |
|------|----------|
| **BendSQL CLI (`GET`)** | 在 BendSQL 中执行 `GET @export_stage/orders_parquet/ ./local_dir/`，详见 [Stages](./01-stages.md)。 |
| **Java (JDBC)** | 使用 [databend-jdbc](/developer/drivers/jdbc) 的 `downloadStream()` 接口或执行 `PRESIGN DOWNLOAD`。 |
| **对象存储 CLI / SDK** | 导出至自有桶时，可直接使用 `aws s3 cp` 等云厂商工具拉取。 |
