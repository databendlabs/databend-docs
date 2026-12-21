---
title: Ngram 索引
sidebar_label: Ngram 索引
sidebar_position: 6
---

Ngram 索引将字符串按固定长度滑动切分为字符子串（`n`-gram）并存入块级 Bloom 旁路文件，无需修改业务 SQL 即可直接加速 `LIKE '%pattern%'` 通配符子串过滤。

## 适用场景

- **免改代码加速存量 `LIKE '%...%'` 查询**：直接为现有的后台检索、BI 报表及业务系统 `LIKE` 模糊查询提速，无需把 SQL 改写为 `QUERY()` 或 `MATCH()`。
- **检索编码、ID、URL、路径与异常堆栈**：匹配无空格或分词边界的连续字符串内部子串（如异常名 `'%ResetByPeer%'`、接口路径 `'%/api/v2/orders%'`、订单号或 SKU 片段）。

## 快速上手

```sql
-- 1. 建表并创建 3-gram 索引（后续新写入自动建索引）
CREATE TABLE app_logs (
  id      BIGINT,
  message STRING
);

INSERT INTO app_logs
SELECT number, concat('worker-', number, ' normal heartbeat') FROM numbers(1000);

INSERT INTO app_logs VALUES
  (2001, 'fatal: upstream socket ResetByPeer on shard-7');

CREATE NGRAM INDEX idx_msg_ngram ON app_logs(message) gram_size = 3;

-- 在线回填建索引前已存在的历史数据块
REFRESH NGRAM INDEX idx_msg_ngram ON app_logs LIMIT 1000;

-- 2. 直接执行标准 LIKE 查询
SELECT id, message FROM app_logs WHERE message LIKE '%ResetByPeer%';

-- 3. 通过 EXPLAIN 确认块级裁剪（`blocks: <..., bloom pruning: X to Y>`）
EXPLAIN
SELECT id, message FROM app_logs WHERE message LIKE '%ResetByPeer%';
```

## Ngram 索引与全文倒排索引选型

| 维度 | Ngram 索引 | [全文倒排索引](03-fulltext-index.md) |
|------|------------|--------------------------------------|
| **最佳适用场景** | 编码、URL、堆栈内部子串定位，以及免改 SQL 的 `LIKE` 加速 | 自然语言检索、嵌套 `VARIANT` JSON 检索与相关性排序 |
| **查询语法** | `WHERE col LIKE '%substring%'` | `WHERE QUERY('col:term')` 或 `MATCH(col, 'term')` |
| **匹配能力** | 任意位置的连续字符子串匹配 | 分词词项、短语、布尔逻辑、`fuzziness` 纠错与 BM25 `SCORE()` 排序 |
| **支持列类型** | `STRING` / `VARCHAR` | `STRING` / `VARCHAR` 及 `VARIANT` |

## 参数配置

| 选项 | 默认值 | 配置建议 |
|------|--------|----------|
| `gram_size` | `3` | 查询子串长度达到 `gram_size` 及以上时即可触发块级裁剪；日志、URL 与编码场景推荐 `3` 或 `4`。 |
| `bloom_size` | `1048576`（`1 MiB`） | 单块 Bloom 位图大小（`512` 至 `10485760` 字节）；长文本且不同子串极多时可调至 `2–4 MiB` 进一步提高裁剪精度。 |

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/create-ngram-index) | 创建或替换 Ngram 索引（可配置 `gram_size` 与 `bloom_size`） |
| [`REFRESH NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/refresh-ngram-index) | 在线增量回填历史数据块（支持 `LIMIT <n>`） |
| [`DROP NGRAM INDEX`](/sql/sql-commands/ddl/ngram-index/drop-ngram-index) | 删除 Ngram 索引 |
| [`SHOW INDEXES`](/sql/sql-commands/administration-cmds/show-indexes) | 查看表上的索引定义 |
