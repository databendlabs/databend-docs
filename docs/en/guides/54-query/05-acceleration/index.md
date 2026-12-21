---
title: Indexes & Query Acceleration
sidebar_label: Indexes & Acceleration
---

Choose the right acceleration capability for your workload and query pattern—from physical data layout and online JSON column materialization to text, vector, and spatial indexes.

## Match Your Workload

| Scenario & Query Pattern | Capability | How It Helps | Community | Enterprise | Cloud |
|--------------------------|------------|--------------|:---------:|:----------:|:-----:|
| Range filters (`=`, `BETWEEN`, `IN`) and ordered scans on large tables | [**Cluster Key**](00-cluster-key.md) | Sorts and co-locates related values across Parquet blocks for Zone Map pruning | ✅ | ✅ | ✅ |
| Time-series windows, regional/tenant isolation, or hash-bucketed lookups | [**Table Partitioning**](partition-by.md) | Physically isolates data by partition key so queries target only matching partitions | ✅ | ✅ | ✅ |
| Ad-hoc analytics on dynamic, evolving `VARIANT` JSON documents | [**Virtual Column**](01-virtual-column.md) | Automatically extracts accessed JSON paths into columnar sidecars (`_vb_v2`) with zero DDL | ❌ | ✅ | ✅ |
| High-frequency JSON keys or derived metrics needing indexes or zero-SQL-change speedup | [**Stored Column**](02-stored-column.md) | Adds typed computed columns in `0`-IO, backfills sidecars online, and rewrites matching expressions | ❌ | ✅ | ✅ |
| Keyword, phrase, boolean, fuzzy, and BM25-ranked search on text or JSON | [**Full-Text Index**](03-fulltext-index.md) | Indexes terms across `STRING` and `VARIANT` columns for `QUERY()`, `MATCH()`, and `SCORE()` | ✅ | ✅ | ✅ |
| Wildcard substring matching (`LIKE '%code%'`) on logs, URLs, IDs, or legacy apps | [**Ngram Index**](ngram-index.md) | Indexes sliding character substrings in Bloom sidecars without changing `LIKE` SQL | ✅ | ✅ | ✅ |
| Semantic similarity search and RAG Top-K retrieval on embeddings | [**Vector Index**](/guides/query/vector-db) | Builds HNSW vector indexes ([DDL](/sql/sql-commands/ddl/vector-index)) for fast nearest-neighbor retrieval | ✅ | ✅ | ✅ |
| Radius, bounding-box, and polygon containment queries on `GEOMETRY` data | [**Spatial Index**](/guides/query/geo-analytics) | Builds spatial pruning indexes ([DDL](/sql/sql-commands/ddl/spatial-index)) for `ST_INTERSECTS` / `ST_WITHIN` | ✅ | ✅ | ✅ |
| Recurring heavy aggregations powering reports and dashboards | [**Materialized Views**](/sql/sql-commands/ddl/view/materialized-view) | Precomputes and persists single-table aggregation projections | ❌ | ✅ | ✅ |
| High-concurrency BI dashboards and interactive `RESULT_SCAN` post-filtering | [**Query Result Cache**](query-result-cache.md) | Serves repeated queries in milliseconds from object storage while data is unchanged | ✅ | ✅ | ✅ |

## Online Backfill (`REFRESH`)

**Stored Columns**, **Virtual Columns**, and **all secondary indexes** (`INVERTED`, `NGRAM`, `VECTOR`, `SPATIAL`) materialize newly written blocks automatically. When you enable one on an existing table, use `REFRESH` to backfill historical blocks online as sidecar files—**without pausing writes or rewriting base Parquet files**:

| Target | Backfill Command | Options |
|--------|------------------|---------|
| Stored Column | [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) `[<cols>] ON <table>` | `WHERE <expr>` (hot partitions first), `LIMIT <n>` |
| Virtual Column | [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) `ON <table>` | `WHERE segment_location \| block_location`, `LIMIT <n>`, `OVERWRITE` |
| Secondary Index | `REFRESH {` [`INVERTED`](/sql/sql-commands/ddl/inverted-index/refresh-inverted-index) `\|` [`NGRAM`](/sql/sql-commands/ddl/ngram-index/refresh-ngram-index) `\|` [`VECTOR`](/sql/sql-commands/ddl/vector-index/refresh-vector-index) `\|` [`SPATIAL`](/sql/sql-commands/ddl/spatial-index/refresh-spatial-index) `} INDEX <idx> ON <table>` | `LIMIT <n>` |

Every `REFRESH` command skips blocks that are already up to date and returns `refreshed_blocks` (`UInt64`), returning `0` once complete.
