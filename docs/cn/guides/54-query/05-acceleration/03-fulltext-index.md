---
title: 全文倒排索引（Full-Text Index）
sidebar_label: 全文倒排索引
sidebar_position: 5
---

:::info
想要查看端到端检索实战？请参阅 [全文与 JSON 检索指南](/guides/query/json-search)。
:::

全文倒排索引（`INVERTED INDEX`）支持在 `STRING` 与 [`VARIANT`](/sql/sql-reference/data-types/variant) 列上索引词项与位置信息，为大规模文本与 JSON 文档提供亚秒级关键词、精确短语、布尔组合、模糊纠错和 BM25 相关性排序检索。

## 适用场景

- **可观测性与大规模日志排障**：在一条查询中同时检索日志正文短语与 JSON 标签路径（如 `QUERY('message:"connection timeout" AND meta.env:prod')`）。
- **商品、文档与知识库搜索**：按 BM25 相关性得分排序（`SCORE()`）、支持拼写纠错模糊匹配（`'fuzziness=1'`），并提供中、英、日多语种分词（含自定义词典）。
- **SQL + 全文 + 向量混合检索**：在同一张表上组合 `QUERY()` 全文过滤、结构化 SQL 聚合分析与 HNSW 向量语义召回。

## 快速上手

```sql
-- 1. 创建包含文本与半结构化 JSON 列的日志表
CREATE TABLE service_logs (
  id      BIGINT,
  message STRING,
  meta    VARIANT
);

INSERT INTO service_logs VALUES
  (1, 'upstream connection timeout on payment gateway', '{"env": "prod", "region": "us-east"}'),
  (2, 'healthcheck passed',                             '{"env": "prod", "region": "eu-west"}'),
  (3, 'connection timeout during retry',                '{"env": "staging", "region": "us-east"}');

-- 2. 在 STRING 与 VARIANT 列上创建倒排索引（后续新写入自动建索引）
CREATE INVERTED INDEX idx_logs ON service_logs(message, meta);

-- 在线回填建索引前已存在的历史数据块
REFRESH INVERTED INDEX idx_logs ON service_logs LIMIT 1000;

-- 3. 跨文本列与 JSON 嵌套字段联合检索，并按 BM25 相关性排序
SELECT id, message, SCORE() AS relevance
FROM service_logs
WHERE QUERY('message:"connection timeout" AND meta.env:prod')
ORDER BY relevance DESC;

-- 4. 通过 EXPLAIN 确认倒排裁剪（`blocks: <..., inverted pruning: X to Y>`）
EXPLAIN
SELECT id FROM service_logs WHERE QUERY('message:timeout AND meta.env:prod');
```

## 检索函数与分词配置

| 函数 | 语法示例 | 适用场景 |
|------|----------|----------|
| [`QUERY()`](/sql/sql-functions/search-functions/query) *（推荐）* | `WHERE QUERY('title:"云数仓" AND (body:rust OR meta.tag:olap)')` | 多字段布尔组合、精确短语、`VARIANT` 嵌套路径（`col.a.b:val`）及 `'fuzziness=1'` |
| [`MATCH()`](/sql/sql-functions/search-functions/match) | `WHERE MATCH(message, 'kubernetes timeout', 'fuzziness=1')` | 单列关键词或模糊匹配 |
| [`SCORE()`](/sql/sql-functions/search-functions/score) | `SELECT id, SCORE() FROM t WHERE QUERY(...) ORDER BY SCORE() DESC` | 返回并按 BM25 相关性得分过滤或排序 |

| 索引选项 | 可选值 | 选型建议 |
|----------|--------|----------|
| `TOKENIZER` | `'english'`（默认）、`'chinese'`, `'japanese'`, `'whitespace'` | 中文文本用 `'chinese'`；已按空格分隔的日志用 `'whitespace'`；日语可用 `'japanese'` 配合 `MODE = 'decompose'` 与 `USER_DICTIONARY` |
| `FILTERS` | `'english_stop,english_stemmer'`、`'chinese_stop'`、`'japanese_stop,japanese_stemmer'` | 默认自动转小写；自然语言文档检索可叠加停用词过滤与词干提取 |
| `INDEX_RECORD` | `'position'`（默认）、`'freq'`、`'basic'` | 需要短语检索（`"exact phrase"`）保留 `'position'`；仅需关键词匹配可选 `'freq'` 或 `'basic'` 以减小索引体积 |

:::note
单表内每个列最多归属一个倒排索引（一个多列倒排索引可同时覆盖多个列）。对于编码、ID、URL 等无分词边界的 `LIKE '%abc%'` 子串匹配场景，请参阅 [Ngram 索引](ngram-index.md)。
:::

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | 在 `STRING` / `VARIANT` 列上创建或替换全文倒排索引 |
| [`REFRESH INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/refresh-inverted-index) | 在线增量回填历史数据块（支持 `LIMIT <n>`） |
| [`DROP INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/drop-inverted-index) | 删除倒排索引 |
| [`SHOW INDEXES`](/sql/sql-commands/administration-cmds/show-indexes) | 查看表上的索引定义 |
