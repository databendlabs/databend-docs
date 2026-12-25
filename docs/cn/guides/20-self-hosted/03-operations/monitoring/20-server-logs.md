---
title: 获取服务端日志
sidebar_label: 服务端日志
---

在私有化部署环境中排查查询报错或节点异常时，可结合节点日志文件与查询历史表进行定位。

## 1. 查看节点日志文件

`databend-query` 与 `databend-meta` 会将日志输出到 `[log.file]` 配置的目录（默认 `.databend/logs`），日志时间统一使用 UTC：

```bash
# 查看 databend-query 日志中最近的错误记录
grep -i "ERROR" .databend/logs/databend-query*.log | tail -n 50
```

如需调整日志级别、输出目录、滚动策略或标准错误输出，请参见 [`databend-query.toml`](/guides/self-hosted/references/node-config/query-config#log-section) 与 [`databend-meta.toml`](/guides/self-hosted/references/node-config/metasrv-config#log-configuration)。

## 2. 通过 SQL 排查失败查询

开启历史日志后，可直接查询 [`system_history.query_history`](/sql/sql-reference/system-history-tables/query-history) 获取异常 SQL 与错误码：

```sql
SELECT event_time, query_id, sql_user, exception_code, exception_text, query_text
FROM system_history.query_history
WHERE exception_code != 0
ORDER BY event_time DESC
LIMIT 20;
```
