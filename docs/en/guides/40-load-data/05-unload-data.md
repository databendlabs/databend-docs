---
title: Unload & Download Data
sidebar_label: Unload Data
---

import FunctionDescription from '@site/src/components/FunctionDescription';

Export tables or query results to a stage or external object storage with [`COPY INTO <location>`](/sql/sql-commands/dml/dml-copy-into-location), then download files via presigned URLs or CLI.

## 1. Export Data to a Stage or Bucket

```sql
CREATE STAGE IF NOT EXISTS export_stage;

-- Export as Parquet (recommended for analytics)
COPY INTO @export_stage/orders_parquet/
FROM orders
FILE_FORMAT = (TYPE = PARQUET)
DETAILED_OUTPUT = TRUE;

-- Export query result as CSV / TSV / NDJSON
COPY INTO @export_stage/orders_csv/
FROM (SELECT order_id, status, amount FROM orders WHERE status = 'paid')
FILE_FORMAT = (TYPE = CSV FIELD_DELIMITER = ',' COMPRESSION = GZIP)
SINGLE = FALSE
MAX_FILE_SIZE = 134217728;

-- Or export directly to your own S3 bucket
COPY INTO 's3://my-bucket/exports/orders/'
CONNECTION = (CONNECTION_NAME = 'my_s3_conn')
FROM orders
FILE_FORMAT = (TYPE = NDJSON);
```

Supported export types: `PARQUET`, `CSV`, `TSV`, and `NDJSON`. Run `LIST @export_stage;` to inspect exported file paths and sizes.

### CSV Output Compatibility {/* #csv-output-compatibility */}

<FunctionDescription description="Introduced or updated: v1.2.967-nightly"/>

- The default `QUOTE_STYLE = 'QUOTE_NOT_NULL'` now quotes every non-NULL value, including numbers, `BOOLEAN`, and non-empty `BINARY`. Older builds left numeric values unquoted.
- If a downstream reader expects unquoted numbers, use the new [`QUOTE_STYLE = 'QUOTE_NON_NUMERIC'`](/sql/sql-reference/file-format-options#csv-quote-style). This style leaves integers, floats, and `DECIMAL` unquoted unless the CSV format requires quotes. TSV output is unchanged.
- All styles quote empty `STRING`/`BINARY` values and non-NULL values equal to `NULL_DISPLAY`. On reload, keep `QUOTED_EMPTY_FIELD_AS = STRING` and `ALLOW_QUOTED_NULLS = false` with matching delimiters, quote character, `NULL_DISPLAY`, and `BINARY_FORMAT`.

## 2. Download Exported Files

### Option A: Temporary Presigned URL (Recommended)

Generate a time-bounded download URL with [`PRESIGN`](/sql/sql-commands/ddl/stage/presign):

```sql
PRESIGN DOWNLOAD @export_stage/orders_parquet/<file_name> EXPIRE = 7200;
```

- When `headers` is `{}`: download directly in a browser or with cURL:
  ```bash
  curl --fail --location --output orders.parquet '<presigned-url>'
  ```
- When `headers` is non-empty: pass each returned header via `--header '<name>: <value>'` in cURL or your HTTP client. Do not log or share presigned URLs publicly.

### Option B: CLI, JDBC, or Storage SDK

| Method | Usage |
|--------|-------|
| **BendSQL CLI (`GET`)** | Run `GET @export_stage/orders_parquet/ ./local_dir/` in BendSQL. See [Stages](./01-stages.md). |
| **Java (JDBC)** | Use `downloadStream()` in [databend-jdbc](/developer/drivers/jdbc) or execute `PRESIGN DOWNLOAD`. |
| **Cloud Storage CLI / SDK** | Download directly with `aws s3 cp` or provider SDKs when exporting to your own bucket. |
