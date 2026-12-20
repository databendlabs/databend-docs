---
title: 索引与查询加速
sidebar_label: 索引与查询加速
---

通过物理聚簇与分区裁剪、`VARIANT` 虚拟列、查询结果缓存以及全文倒排/Ngram 索引加速分析与检索查询。

| 能力 | 作用 | 社区版 | 企业版 | Cloud |
|------|------|:------:|:------:|:-----:|
| [**聚簇键**](00-cluster-key.md) | 按指定列组织物理数据块（`Cluster Key`），加速范围与点查裁剪 | ✅ | ✅ | ✅ |
| [**表分区**](partition-by.md) | 按分区键物理隔离数据，在扫描前直接裁剪无关分区 | ✅ | ✅ | ✅ |
| [**虚拟列**](01-virtual-column.md) | 将高频访问的 `VARIANT`/JSON 路径自动列式化加速 | ❌ | ✅ | ✅ |
| [**全文倒排索引**](03-fulltext-index.md) | 构建倒排索引，加速 `MATCH` / `QUERY()` 全文检索与相关性排序 | ✅ | ✅ | ✅ |
| [**Ngram 索引**](ngram-index.md) | 加速长文本上的 `LIKE '%keyword%'` 子串模糊匹配 | ✅ | ✅ | ✅ |
| [**查询结果缓存**](query-result-cache.md) | 自动缓存并复用重复执行的相同查询结果 | ✅ | ✅ | ✅ |
| [**物化视图**](/sql/sql-commands/ddl/view/materialized-view) | 持久化单表预聚合结果供高频报表直接复用 | ❌ | ✅ | ✅ |

排查慢查询与算子耗时请参阅 [SQL 审计日志](/guides/security/audit-trail)；了解底层引擎实现请参阅 [引擎架构原理](/developer/architecture)。
