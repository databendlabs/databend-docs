---
title: Indexes & Query Acceleration
sidebar_label: Indexes & Acceleration
---

Accelerate analytical and search queries with physical data layout, semi-structured virtual columns, result caching, and inverted/Ngram text indexes.

| Feature | Purpose | Community | Enterprise | Cloud |
|---------|---------|:---------:|:----------:|:-----:|
| [**Cluster Key**](00-cluster-key.md) | Organize blocks physically for range and point pruning | ✅ | ✅ | ✅ |
| [**Table Partitioning**](partition-by.md) | Isolate partitions and prune before scanning | ✅ | ✅ | ✅ |
| [**Virtual Column**](01-virtual-column.md) | Materialize hot `VARIANT`/JSON paths into columnar storage | ❌ | ✅ | ✅ |
| [**Full-Text Index**](03-fulltext-index.md) | Inverted index for `MATCH` / `QUERY()` search and BM25 scoring | ✅ | ✅ | ✅ |
| [**Ngram Index**](ngram-index.md) | Accelerate substring and `%keyword%` `LIKE` filters | ✅ | ✅ | ✅ |
| [**Query Result Cache**](query-result-cache.md) | Reuse results of repeated identical queries | ✅ | ✅ | ✅ |
| [**Materialized Views**](/sql/sql-commands/ddl/view/materialized-view) | Persist precomputed aggregations and projections | ❌ | ✅ | ✅ |

For slow-query diagnosis with `system_history`, see [Troubleshooting](/guides/security/audit-trail); for engine internals, see [How Databend Works](/developer/architecture).
