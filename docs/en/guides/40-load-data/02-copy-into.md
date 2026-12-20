---
title: Bulk Load with COPY INTO
sidebar_label: COPY INTO
---

Use [`COPY INTO <table>`](/sql/sql-commands/dml/dml-copy-into-table) to bulk-load Parquet, NDJSON, CSV, TSV, ORC, and Avro files from a [Stage](./01-stages.md), object-storage URI, or HTTPS endpoint with automatic file deduplication and inline SQL transformations.

## 1. Supported File Formats

| Format | `TYPE` | Common Options | Best For |
|--------|--------|----------------|----------|
| **Parquet** | `PARQUET` | Columnar schema & compression auto-detected | Production analytics & bulk lakehouse loads (**recommended**, 50–200 MB per file) |
| **NDJSON** | `NDJSON` | `COMPRESSION = AUTO \| GZIP \| ZSTD` | Semi-structured JSON Lines, logs, and `VARIANT` columns |
| **CSV / TSV** | `CSV` / `TSV` | `FIELD_DELIMITER`, `RECORD_DELIMITER`, `SKIP_HEADER = 1`, `QUOTE`, `COMPRESSION = AUTO` | Tabular exports and delimited text |
| **ORC / Avro** | `ORC` / `AVRO` | Embedded schema auto-detected | Hadoop/Hive and Kafka Schema Registry archives |

See [Input & Output File Formats](/sql/sql-reference/file-format-options) for all format options.

## 2. Production Controls & Idempotency

| Option | Default | Production Guidance |
|--------|---------|---------------------|
| *(Idempotency)* | Tracks loaded files | `COPY INTO` records file metadata and skips already-ingested files automatically |
| `FORCE = TRUE` | `FALSE` | Reloads all matching files even if previously ingested (beware of duplicate rows) |
| `PURGE = TRUE` | `FALSE` | Deletes source files from the stage immediately after a successful load |
| `ON_ERROR` | `ABORT_STATEMENT` | Set `'CONTINUE'` or `'SKIP_FILE_<N>'` when dirty CSV/JSON rows should not abort the batch |
| `SIZE_LIMIT` / `MAX_FILES` | Unlimited | Cap bytes or file count per run to bound warehouse memory and execution duration |

```sql
-- Load Parquet files idempotently with bounded batch size
COPY INTO orders
FROM @raw_stage/2026/
PATTERN = 'orders_2026.*[.]parquet'
FILE_FORMAT = (TYPE = PARQUET)
MAX_FILES = 1000
PURGE = FALSE;

-- Load gzipped CSV files while tolerating malformed rows
COPY INTO orders_staging
FROM @raw_stage/csv/
FILES = ('orders_jan.csv.gz', 'orders_feb.csv.gz')
FILE_FORMAT = (TYPE = CSV FIELD_DELIMITER = ',' SKIP_HEADER = 1 COMPRESSION = GZIP)
ON_ERROR = CONTINUE;
```

## 3. Transform Columns Inline on Load {/* #transform-on-load */}

Wrap `SELECT ... FROM @stage` inside `COPY INTO` to subset columns, reorder fields, cast data types, extract JSON fields, or compute derived expressions in a single scan—without staging temporary tables:

```sql
COPY INTO orders (order_id, customer_id, status, amount, created_at)
FROM (
    SELECT
        $1:order_id::BIGINT,
        $1:customer.id::BIGINT,
        LOWER($1:status::VARCHAR),
        ($1:cents::DECIMAL(18, 2)) / 100,
        TO_TIMESTAMP($1:ts::VARCHAR)
    FROM @raw_stage/events_ndjson/
)
PATTERN = '.*[.]ndjson[.]gz'
FILE_FORMAT = (TYPE = NDJSON COMPRESSION = GZIP);
```
