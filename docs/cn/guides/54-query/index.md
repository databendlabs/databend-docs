---
title: 分析与检索
sidebar_label: 分析与检索
---

Databend 在同一套引擎与对象存储数据副本上融合 **SQL 分析** 与 **混合检索**（全文、JSON、向量与地理空间），并内置聚簇键、表分区、虚拟列及全文倒排/向量索引加速。

## 核心工作负载

| 指南 | 负载类型 | 涵盖内容 |
|------|----------|----------|
| [**SQL 分析**](./00-sql-analytics.md) | OLAP 与 BI 报表 | 关系表建模、多表关联、窗口函数、聚合计算与物化视图 |
| [**全文与 JSON 检索**](./01-json-search.md) | 关键词与半结构化检索 | `VARIANT` 列、全文倒排索引、`MATCH` / `QUERY()` 检索与位图过滤 |
| [**向量检索**](./02-vector-db.md) | 语义检索与 RAG | `VECTOR` 嵌入、HNSW 向量索引、余弦距离计算，以及 SQL + 向量混合过滤 |
| [**地理空间分析**](./03-geo-analytics.md) | 空间位置查询 | `GEOMETRY` 类型、距离/多边形空间过滤与轨迹关联分析 |
| [**索引与查询加速**](./05-acceleration/index.md) | 分析与检索调优 | 聚簇键、表分区、虚拟列与存储计算列、全文倒排 / Ngram / 向量 / 空间索引及查询结果缓存 |

关于实时数据导入与增量流水线编排，请参阅 [Stream 变更流](/guides/pipelines/streams) 与 [Task 任务调度](/guides/pipelines/tasks)。
