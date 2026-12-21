---
title: Ngram Index
sidebar_label: Ngram Index
sidebar_position: 6
---

Ngram indexes split string values into sliding fixed-length character substrings (`n`-grams) stored in per-block Bloom sidecars, accelerating wildcard `LIKE '%pattern%'` filters directly without changing SQL queries.

## When to Use

- **Accelerate existing `LIKE '%...%'` queries transparently**: Speed up BI dashboards, admin consoles, and legacy SQL applications that rely on standard `LIKE` wildcard filters without rewriting queries to `QUERY()` or `MATCH()`.
- **Search inside codes, IDs, URLs, paths, and stack traces**: Match contiguous substrings anywhere inside identifiers, exception names (`'%ResetByPeer%'`), file paths (`'%/api/v2/orders%'`), or SKU numbers where words are not separated by spaces.

## Quick Start

```sql
-- 1. Create a table and attach a 3-gram index (new writes index automatically)
CREATE TABLE app_logs (
  id      BIGINT,
  message STRING
);

INSERT INTO app_logs
SELECT number, concat('worker-', number, ' normal heartbeat') FROM numbers(1000);

INSERT INTO app_logs VALUES
  (2001, 'fatal: upstream socket ResetByPeer on shard-7');

CREATE NGRAM INDEX idx_msg_ngram ON app_logs(message) gram_size = 3;

-- Backfill blocks written before the index was created
REFRESH NGRAM INDEX idx_msg_ngram ON app_logs LIMIT 1000;

-- 2. Run standard LIKE queries with zero SQL changes
SELECT id, message FROM app_logs WHERE message LIKE '%ResetByPeer%';

-- 3. Confirm block pruning in EXPLAIN (`blocks: <..., bloom pruning: X to Y>`)
EXPLAIN
SELECT id, message FROM app_logs WHERE message LIKE '%ResetByPeer%';
```

## Ngram Index vs. Full-Text Index

| Dimension | Ngram Index | [Full-Text Index](03-fulltext-index.md) |
|-----------|-------------|-----------------------------------------|
| **Best scenario** | Substring lookups on codes, URLs, stack traces, and existing `LIKE` queries | Natural-language search, nested `VARIANT` search, and relevance ranking |
| **Query syntax** | `WHERE col LIKE '%substring%'` | `WHERE QUERY('col:term')` or `MATCH(col, 'term')` |
| **Capabilities** | Arbitrary contiguous character substrings | Tokenized terms, phrases, boolean operators, `fuzziness`, and BM25 `SCORE()` |
| **Column types** | `STRING` / `VARCHAR` | `STRING` / `VARCHAR` and `VARIANT` |

## Index Options

| Option | Default | Guidance |
|--------|---------|----------|
| `gram_size` | `3` | Substring patterns of length `>= gram_size` use the index (`3` or `4` suits most log, URL, and code workloads). |
| `bloom_size` | `1048576` (`1 MiB`) | Per-block Bloom filter size (`512` to `10485760` bytes). Increase to `2–4 MiB` on wide text blocks with high distinct substring counts for tighter pruning. |

## Related Commands

| Command | Purpose |
|---------|---------|
| [`CREATE NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/create-ngram-index) | Create or replace an Ngram index (`gram_size` and `bloom_size` configurable) |
| [`REFRESH NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/refresh-ngram-index) | Backfill historical blocks online (`LIMIT <n>` supported) |
| [`DROP NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/drop-ngram-index) | Remove an Ngram index |
| [`SHOW INDEXES`](/sql/sql-commands/administration-cmds/show-indexes) | List index definitions on tables |
