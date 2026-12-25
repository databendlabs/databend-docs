---
title: 追踪 Databend
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.199"/>

Databend 支持通过 OpenTelemetry（OTLP）导出分布式链路追踪，并提供详细日志输出，帮助你排查故障并分析查询执行性能。

## 启用 OpenTelemetry 追踪

在 [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 中配置 `[log.tracing]` 段落。各参数详情请参阅 [Query 配置](../../04-references/node-config/query-config.md)。

1. 在 `databend-query.toml` 中添加 `[log.tracing]` 配置：

```toml title='databend-query.toml'
[log.tracing]
on = true
capture_log_level = "TRACE"
otlp_endpoint = "http://127.0.0.1:4317"
```

2. 指定配置文件启动 `databend-query`：

```bash
./databend-query -c databend-query.toml
```

3. 分析单条查询前，可在 SQL 会话中将 `max_threads` 设为 `1`，使追踪时间线更加清晰：

```sql
SET max_threads = 1;
```

## 通过环境变量临时调整日志级别

若只需临时提高日志输出级别而不修改 `databend-query.toml` 中的 `[log.file]`，可在启动 `databend-query` 时传入 `LOG_LEVEL`：

```bash
LOG_LEVEL=DEBUG ./databend-query -c databend-query.toml
```

:::note
日志与追踪时间戳始终以 UTC 记录，不受 Databend 会话时区设置影响。
:::