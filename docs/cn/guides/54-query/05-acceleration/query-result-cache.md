---
title: 查询结果缓存
sidebar_label: 查询结果缓存
sidebar_position: 7
---

查询结果缓存会将精简的查询结果集持久化至对象存储；在底层表数据未变更期间，对重复的分析查询直接以毫秒级返回结果。

## 适用场景

- **高并发 BI 看板与大屏指标**：多位用户同时打开或刷新同一核心看板时，在相同权限与会话设置下直接跨会话复用结果集，实现毫秒级响应。
- **查询结果的交互式下钻、分页与导出**：大查询执行完成后，通过 [`RESULT_SCAN(LAST_QUERY_ID())`](/sql/sql-functions/table-functions/result-scan) 直接对缓存结果做二次过滤、排序或分页。
- **周期更新的分析集市与报表库**：适用于按批次或微批更新、读多写少的报表表；一旦底层表快照发生写入变更，旧缓存自动失效以保证强一致性。

## 快速上手

```sql
-- 1. 在当前会话开启（也可使用 SET GLOBAL 全局开启）
SET enable_query_result_cache = 1;

-- 可选：测试阶段将缓存耗时门槛设为 0 秒
SET query_result_cache_min_execute_secs = 0;

-- 2. 执行聚合查询并将结果写入缓存
SELECT region, count(*) AS orders, sum(amount) AS revenue
FROM orders
WHERE order_date >= '2026-01-01'
GROUP BY region;

-- 3. 表数据未变更且在有效期内再次执行，毫秒级直接命中返回
SELECT region, count(*) AS orders, sum(amount) AS revenue
FROM orders
WHERE order_date >= '2026-01-01'
GROUP BY region;

-- 4. 对刚执行完的结果做二次筛选，或查看缓存列表
SELECT * FROM RESULT_SCAN(LAST_QUERY_ID()) WHERE revenue > 100000;
SELECT query_id, result_size, num_rows, active_result_scan FROM system.query_cache;
```

## 命中条件与参数配置

同时满足以下条件时，查询会自动跨会话命中缓存：

- **规范化 SQL AST**、生效会话设置（如时区）、目标表对象以及行级访问/列脱敏安全策略一致。
- 首次查询首块耗时不少于 `query_result_cache_min_execute_secs`，结果大小不超过 `query_result_cache_max_bytes`，且未超过 `query_result_cache_ttl_secs` 有效期。
- 引用表的快照未发生变更（或针对允许最终一致性的看板显式开启了 `query_result_cache_allow_inconsistent = 1`）。

以下参数均同时支持会话级（`SET`）与全局级（`SET GLOBAL`）：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `enable_query_result_cache` | `0` | 启用（`1`）或禁用（`0`）查询结果缓存 |
| `query_result_cache_min_execute_secs` | `1` | 触发缓存的最小执行耗时（秒） |
| `query_result_cache_max_bytes` | `1048576`（`1 MiB`） | 单条查询结果允许缓存的最大字节数 |
| `query_result_cache_ttl_secs` | `300`（`5 分钟`） | 缓存结果的有效期（秒） |
| `query_result_cache_allow_inconsistent` | `0` | 设为 `1` 时允许在 TTL 内即使底层表已更新仍返回缓存结果 |

## 相关命令

| 命令 | 用途 |
|------|------|
| [`SET`](/sql/sql-commands/administration-cmds/set-var) / [`SET GLOBAL`](/sql/sql-commands/administration-cmds/set-global) | 开启并调整查询结果缓存参数 |
| [`RESULT_SCAN('<query_id>')`](/sql/sql-functions/table-functions/result-scan) | 直接查询历史缓存结果集（常配合 `LAST_QUERY_ID()` 使用） |
| `SELECT * FROM system.query_cache` | 查看缓存元数据、结果大小、行数及过期信息 |
