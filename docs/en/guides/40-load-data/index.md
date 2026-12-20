---
title: Load Data
---

Load files from cloud object storage, local disk, or HTTPS endpoints into Databend, evolve schemas automatically on load, and export results back to storage.

| Guide | Purpose |
|-------|---------|
| [**Stages**](./01-stages.md) | Connect S3, OSS, COS, GCS, Azure, or MinIO buckets (`CONNECTION` + `STAGE`), upload files, filter with `PATTERN`, and query staged files directly |
| [**COPY INTO**](./02-copy-into.md) | Bulk-load Parquet, NDJSON, CSV, TSV, ORC, and Avro files idempotently with error handling and inline `SELECT` transformations |
| [**Schema Evolution**](./03-schema-evolution.md) | Automatically append missing columns when loading evolving Parquet or NDJSON payloads |
| [**Local & HTTP Load**](./04-local-and-http.md) | Stream local files or buffers directly with `@_databend_load` (`BendSQL`, Python, JDBC) or load remote `https://` URLs |
| [**Unload Data**](./05-unload-data.md) | Export tables or query results to Parquet, CSV, TSV, or NDJSON and download via `PRESIGN` |

- **Database CDC & Kafka**: For managed visual sync (MySQL, PostgreSQL, TiDB, Kafka, S3 SQS), see [Cloud Data Integration](/guides/cloud/data-integration); for Flink CDC, Debezium, Kafka Connect, Vector, and Airbyte, see [Integrations](/integrations).
- **In-Warehouse ETL**: To process newly loaded rows incrementally, see [Data Pipelines (ETL)](/guides/pipelines).
