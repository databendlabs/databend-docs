---
title: SQL 审计日志（system_history）
sidebar_label: SQL 审计日志
---

Databend 在租户隔离的 `system_history` 系统表中自动记录每条 SQL 执行、库表/列读写明细、登录认证事件、算子级执行剖析（Profile）与节点日志，支持直接用标准 SQL 完成安全合规审计与慢查询/报错诊断。

## `system_history` 核心表

| 系统表 | 记录内容 | 常用关键字段 |
|--------|----------|--------------|
| [`system_history.query_history`](/sql/sql-reference/system-history-tables/query-history) | 全量 SQL 执行轨迹（`log_type`: `1`=开始, `2`=完成, `3`=报错, `4`=中止） | `query_id`、`sql_user`、`query_kind`、`query_text`、`query_duration_ms`、`scan_bytes`、`written_rows`、`join_spilled_bytes`、`exception_code`、`exception_text`、`client_address` |
| [`system_history.access_history`](/sql/sql-reference/system-history-tables/access-history) | 每次查询访问或修改的库、表、列及 Stage 明细（JSON 数组） | `query_id`、`query_start`、`user_name`、`base_objects_accessed`、`objects_modified`、`object_modified_by_ddl` |
| [`system_history.login_history`](/sql/sql-reference/system-history-tables/login-history) | 所有 `LoginSuccess` 与 `LoginFailed` 登录认证记录 | `event_time`、`user_name`、`client_ip`、`handler`、`auth_type`、`event_type`、`error_message` |
| `system_history.profile_history` | 算子级执行剖析统计（输出行/字节、输入行/字节、CPU 耗时） | `timestamp`、`query_id`、`profiles` (`VARIANT`)、`statistics_desc` |
| `system_history.log_history` | 按 `query_id` 和 `warehouse_id` 关联的结构化服务日志 | `timestamp`、`log_level`、`target`、`warehouse_id`、`query_id`、`message`、`fields` |

## 审计与慢查询诊断常用 SQL

```sql
-- 1. 审计最近 24 小时的失败登录尝试
SELECT event_time, user_name, client_ip, handler, error_message
FROM system_history.login_history
WHERE event_type = 'LoginFailed'
  AND event_time > now() - INTERVAL 24 HOUR
ORDER BY event_time DESC;

-- 2. 追溯用户或 AI Agent 访问、修改了哪些表和列
SELECT query_start, user_name, query_id, base_objects_accessed, objects_modified, object_modified_by_ddl
FROM system_history.access_history
WHERE query_start > now() - INTERVAL 24 HOUR
ORDER BY query_start DESC
LIMIT 50;

-- 3. 查找最近 1 小时耗时超过 5 秒的慢查询或报错 SQL
SELECT query_id, sql_user, query_duration_ms, scan_bytes, exception_code, exception_text, query_text
FROM system_history.query_history
WHERE (query_duration_ms > 5000 OR exception_code != 0)
  AND event_time > now() - INTERVAL 1 HOUR
ORDER BY event_time DESC
LIMIT 20;

-- 4. 查看指定 query_id 的算子级执行剖析（Profile）
SELECT query_id, profiles
FROM system_history.profile_history
WHERE query_id = '<query-id>';
```

如需追踪表、视图、Stage 与衍生列之间的上下游依赖关系，请参阅[数据血缘](/guides/data-management/data-lineage)。
