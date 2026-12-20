---
title: Schema Evolution
sidebar_label: Schema Evolution
---

Enable `ENABLE_SCHEMA_EVOLUTION = true` on a Fuse table so [`COPY INTO`](./02-copy-into.md) automatically appends missing columns found in incoming **Parquet** or **NDJSON** files as nullable columns at the end of the table.

## 1. Enable & Run Schema Evolution {/* #schema-evolution */}

> The loading role must hold both `INSERT` and `ALTER` privileges on the target table so Databend can append newly discovered columns before loading rows.

```sql
-- Enable on a new or existing table
CREATE TABLE events (id BIGINT) ENABLE_SCHEMA_EVOLUTION = true;
-- Or: ALTER TABLE events SET OPTIONS (ENABLE_SCHEMA_EVOLUTION = true);

-- Parquet: infers missing columns directly from Parquet file footers
COPY INTO events
FROM @raw_stage/parquet_batches/
FILE_FORMAT = (TYPE = PARQUET MISSING_FIELD_AS = FIELD_DEFAULT);

-- NDJSON: infers top-level fields by sampling records
COPY INTO events
FROM @raw_stage/ndjson_batches/
FILE_FORMAT = (TYPE = NDJSON MISSING_FIELD_AS = FIELD_DEFAULT)
SCHEMA_EVOLUTION = (
    SAMPLE_FILES = AUTO,
    SAMPLE_RECORDS_PER_FILE = AUTO,
    SAMPLE_TOTAL_RECORDS = AUTO
);
```

## 2. NDJSON Sampling & Type Inference Rules

- **Sampling defaults (`AUTO`)**: Samples up to `64` files, `1,000` records per file, and `10,000` records total. Pass explicit positive integers if new fields appear sparsely later in large batches.
- **Shallow inference**: Top-level JSON scalars map to SQL scalar types (`INT` + `FLOAT` merge to `DOUBLE`; conflicting scalar types merge to `VARCHAR`); nested objects and arrays are appended as `VARIANT` columns rather than flattened recursively. `NULL` values mark the column nullable without overriding non-null scalar types.
- **Case matching**: Column matching is case-insensitive by default; add `COLUMN_MATCH_MODE = CASE_SENSITIVE` to match exact field casing.

## 3. Limitations

- Supported for **Parquet** and **NDJSON** files only.
- Appends new nullable columns at the end of the table (rows from files lacking that field receive `NULL`).
- Does not automatically widen existing column types (for example, `INT` to `BIGINT`) and does not drop or rename columns.
