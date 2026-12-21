---
title: Analytics & Search
---

Databend runs **SQL analytics** and **hybrid search** (full-text, JSON, vector, and geospatial) in a single engine on one copy of data in object storage—with built-in clustering, partitioning, virtual columns, and inverted/vector indexes.

## Workloads

| Guide | Workload | What It Covers |
|-------|----------|----------------|
| [**SQL Analytics**](./00-sql-analytics.md) | OLAP & BI | Relational tables, joins, window functions, aggregations, and materialized views |
| [**Full-Text & JSON Search**](./01-json-search.md) | Keyword & Semi-Structured Search | `VARIANT` columns, inverted indexes, `MATCH` / `QUERY()` search, and bitmap filters |
| [**Vector & Hybrid Search**](./02-vector-db.md) | Semantic Retrieval & RAG | `VECTOR` embeddings, HNSW vector indexes, cosine distance, and SQL + vector hybrid filtering |
| [**Geo Analytics**](./03-geo-analytics.md) | Spatial Queries | `GEOMETRY` types, distance/polygon predicates, and spatial joins |
| [**Indexes & Acceleration**](./05-acceleration/index.md) | Query & Search Tuning | Cluster keys, table partitioning, virtual & stored columns, full-text / Ngram / vector / spatial indexes, and query result cache |

For continuous ingestion and incremental pipeline orchestration, see [Streams](/guides/pipelines/streams) and [Tasks](/guides/pipelines/tasks).
