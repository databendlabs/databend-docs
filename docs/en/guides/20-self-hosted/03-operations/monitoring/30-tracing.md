---
title: Tracing Databend
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.199"/>

Databend exports distributed traces over OpenTelemetry (OTLP) and supports verbose query logging to help you troubleshoot and profile query execution.

## Enable OpenTelemetry Tracing

Configure the `[log.tracing]` section in [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml). For details on each parameter, see [[log.tracing] Section](../../04-references/node-config/query-config.md#logtracing-section).

1. Add `[log.tracing]` to `databend-query.toml`:

```toml title='databend-query.toml'
[log.tracing]
on = true
capture_log_level = "TRACE"
otlp_endpoint = "http://127.0.0.1:4317"
```

2. Start `databend-query` with your configuration file:

```bash
./databend-query -c databend-query.toml
```

3. Before profiling a specific query, set `max_threads` to `1` in your SQL session to keep the trace timeline easy to read:

```sql
SET max_threads = 1;
```

## Override Log Level with Environment Variable

To increase log verbosity temporarily without changing `[log.file]` in `databend-query.toml`, pass `LOG_LEVEL` when starting `databend-query`:

```bash
LOG_LEVEL=DEBUG ./databend-query -c databend-query.toml
```

:::note
Log and trace timestamps are always recorded in UTC and are not affected by the Databend session timezone setting.
:::
