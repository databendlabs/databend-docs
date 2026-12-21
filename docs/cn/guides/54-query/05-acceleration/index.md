---
title: 索引与查询加速
sidebar_label: 索引与查询加速
---

根据业务场景与查询模式选择合适的加速能力——涵盖物理数据布局、JSON 列在线物化、全文/向量/空间检索索引以及结果缓存。

## 按业务场景选择

| 适用场景与查询模式 | 加速能力 | 带来的收益 | 社区版 | 企业版 | Cloud |
|--------------------|----------|------------|:------:|:------:|:-----:|
| 大表上的范围过滤（`=`、`BETWEEN`、`IN`）与有序扫描 | [**聚簇键**](00-cluster-key.md) | 按高频过滤列物理排序归并 Parquet 数据块，最大化块级 Zone Map 裁剪 | ✅ | ✅ | ✅ |
| 按时间窗口查询、多租户/区域隔离或高基数哈希点查 | [**表分区**](partition-by.md) | 按分区边界物理隔离数据，查询直达目标分区 | ✅ | ✅ | ✅ |
| 字段动态演进的 `VARIANT` 半结构化 JSON 即席探索 | [**虚拟列**](01-virtual-column.md) | 零 DDL 自动提取高频 JSON 路径为列式旁路文件（`_vb_v2`） | ❌ | ✅ | ✅ |
| 核心 JSON 字段或派生指标需建索引、强类型或免改 SQL 加速 | [**存储计算列**](02-stored-column.md) | `0`-IO 秒级加列、旁路在线回填，并透明改写匹配的业务 SQL 表达式 | ❌ | ✅ | ✅ |
| 文本与嵌套 JSON 的关键词、短语、布尔、纠错及 BM25 相关性检索 | [**全文倒排索引**](03-fulltext-index.md) | 在 `STRING` 与 `VARIANT` 列上构建倒排索引，支持 `QUERY()`、`MATCH()` 与 `SCORE()` | ✅ | ✅ | ✅ |
| 日志、编码、URL 或存量应用中的 `LIKE '%code%'` 子串匹配 | [**Ngram 索引**](ngram-index.md) | 构建字符级滑动子串 Bloom 旁路索引，免改 `LIKE` 语句直接加速 | ✅ | ✅ | ✅ |
| 高维向量相似度检索与 RAG Top-K 语义召回 | [**向量索引**](/guides/query/vector-db) | 构建 HNSW 向量索引（[DDL](/sql/sql-commands/ddl/vector-index)），加速近似最近邻搜索 | ✅ | ✅ | ✅ |
| `GEOMETRY` 坐标的距离、范围与多边形包含查询 | [**空间索引**](/guides/query/geo-analytics) | 构建空间包围盒索引（[DDL](/sql/sql-commands/ddl/spatial-index)），加速 `ST_INTERSECTS` / `ST_WITHIN` | ✅ | ✅ | ✅ |
| 固定维度的重度聚合报表与高频指标看板 | [**物化视图**](/sql/sql-commands/ddl/view/materialized-view) | 预计算并持久化单表聚合与投影结果 | ❌ | ✅ | ✅ |
| 多人并发刷新同一 BI 看板，或用 `RESULT_SCAN` 二次筛选结果 | [**查询结果缓存**](query-result-cache.md) | 底层数据未变时直接从对象存储毫秒级返回结果集 | ✅ | ✅ | ✅ |

## 在线增量回填（`REFRESH`）

**存储计算列**、**虚拟列**及**所有二级索引**（`INVERTED`、`NGRAM`、`VECTOR`、`SPATIAL`）都会对新写入数据自动生效。在存量大表上开启后，可通过统一的 `REFRESH` 命令在线追加旁路文件回填历史块——**不中断写入，也不重写原始 Parquet 文件**：

| 目标类型 | 回填命令 | 可选控制项 |
|----------|----------|------------|
| 存储计算列 | [`REFRESH STORED COLUMN`](/sql/sql-commands/ddl/stored-column/refresh-stored-column) `[<cols>] ON <table>` | `WHERE <expr>`（优先近期热数据）、`LIMIT <n>` |
| 虚拟列 | [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) `ON <table>` | `WHERE segment_location \| block_location`、`LIMIT <n>`、`OVERWRITE` |
| 二级索引 | `REFRESH {` [`INVERTED`](/sql/sql-commands/ddl/inverted-index/refresh-inverted-index) `\|` [`NGRAM`](/sql/sql-commands/ddl/ngram-index/refresh-ngram-index) `\|` [`VECTOR`](/sql/sql-commands/ddl/vector-index/refresh-vector-index) `\|` [`SPATIAL`](/sql/sql-commands/ddl/spatial-index/refresh-spatial-index) `} INDEX <idx> ON <table>` | `LIMIT <n>` |

所有 `REFRESH` 命令均自动跳过已就绪的数据块，并返回单行 `refreshed_blocks`（`UInt64`）；返回 `0` 即代表回填完成。
