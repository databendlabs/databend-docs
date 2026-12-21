---
title: Full-Text Index
sidebar_label: Full-Text Index
sidebar_position: 5
---

:::info
Looking for an end-to-end search walkthrough? See [Full-Text & JSON Search](/guides/query/json-search).
:::

Full-text indexes (`INVERTED INDEX`) index terms and token positions across `STRING` and [`VARIANT`](/sql/sql-reference/data-types/variant) columns, powering sub-second keyword, phrase, boolean, fuzzy, and BM25 relevance-ranked search.

## When to Use

- **Observability & log investigation**: Search billions of log records by error terms, quoted phrases, and nested JSON tags in a single predicate (`QUERY('message:"connection timeout" AND meta.env:prod')`).
- **Document, catalog, and knowledge-base search**: Rank results by BM25 relevance (`SCORE()`), match typos with fuzzy distance (`'fuzziness=1'`), and tokenize English, Chinese, or Japanese text (with optional custom user dictionaries).
- **Hybrid SQL + text + vector search**: Combine full-text `QUERY()` filters with relational SQL aggregations or HNSW vector similarity on one table.

## Quick Start

```sql
-- 1. Create a table with text and semi-structured JSON columns
CREATE TABLE service_logs (
  id      BIGINT,
  message STRING,
  meta    VARIANT
);

INSERT INTO service_logs VALUES
  (1, 'upstream connection timeout on payment gateway', '{"env": "prod", "region": "us-east"}'),
  (2, 'healthcheck passed',                             '{"env": "prod", "region": "eu-west"}'),
  (3, 'connection timeout during retry',                '{"env": "staging", "region": "us-east"}');

-- 2. Create an inverted index across STRING and VARIANT columns (new writes index automatically)
CREATE INVERTED INDEX idx_logs ON service_logs(message, meta);

-- Backfill blocks written before the index was created
REFRESH INVERTED INDEX idx_logs ON service_logs LIMIT 1000;

-- 3. Search across text and nested JSON fields with BM25 ranking
SELECT id, message, SCORE() AS relevance
FROM service_logs
WHERE QUERY('message:"connection timeout" AND meta.env:prod')
ORDER BY relevance DESC;

-- 4. Confirm index pruning in EXPLAIN (`blocks: <..., inverted pruning: X to Y>`)
EXPLAIN
SELECT id FROM service_logs WHERE QUERY('message:timeout AND meta.env:prod');
```

## Search Functions & Tokenizers

| Function | Syntax Example | Best Fit |
|----------|----------------|----------|
| [`QUERY()`](/sql/sql-functions/search-functions/query) *(Recommended)* | `WHERE QUERY('title:"cloud warehouse" AND (body:rust OR meta.tag:olap)')` | Multi-field boolean queries, exact phrases, nested `VARIANT` paths (`col.a.b:val`), and `'fuzziness=1'` |
| [`MATCH()`](/sql/sql-functions/search-functions/match) | `WHERE MATCH(message, 'kubernetes timeout', 'fuzziness=1')` | Single-column keyword or fuzzy matching |
| [`SCORE()`](/sql/sql-functions/search-functions/score) | `SELECT id, SCORE() FROM t WHERE QUERY(...) ORDER BY SCORE() DESC` | Return, filter, and sort by BM25 relevance score |

| Index Option | Supported Values | Guidance |
|--------------|------------------|----------|
| `TOKENIZER` | `'english'` (default), `'chinese'`, `'japanese'`, `'whitespace'` | Match your text language; use `'whitespace'` for space-delimited logs, or `'japanese'` with `MODE = 'decompose'` / `USER_DICTIONARY` |
| `FILTERS` | `'english_stop,english_stemmer'`, `'chinese_stop'`, `'japanese_stop,japanese_stemmer'` | Lowercasing applies by default; add stemmers and stop-word filters for natural-language documents |
| `INDEX_RECORD` | `'position'` (default), `'freq'`, `'basic'` | Keep `'position'` for phrase queries (`"exact phrase"`); choose `'freq'` or `'basic'` for smaller keyword-only indexes |

:::note
Each column can belong to one inverted index per table (a single multi-column index can cover several columns together). For wildcard substring matching (`LIKE '%abc%'`) inside codes, IDs, or URLs without token boundaries, see [Ngram Index](ngram-index.md).
:::

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/create-inverted-index) | Create or replace a full-text index on `STRING` / `VARIANT` columns |
| [`REFRESH INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/refresh-inverted-index) | Backfill historical blocks online (`LIMIT <n>` supported) |
| [`DROP INVERTED INDEX`](/sql/sql-commands/ddl/inverted-index/drop-inverted-index) | Remove an inverted index |
| [`SHOW INDEXES`](/sql/sql-commands/administration-cmds/show-indexes) | List index definitions on tables |
