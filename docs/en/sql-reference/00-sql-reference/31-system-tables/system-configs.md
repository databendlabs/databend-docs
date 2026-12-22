---
title: system.configs
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`system.configs` exposes the effective node configuration of the connected `databend-query` instance (with credentials redacted).

:::note
Access to `system.configs` can be disabled with `disable_system_table_load = true` under `[query]` in `databend-query.toml` (for example, on Databend Cloud).
:::

```sql
SELECT "group", name, value
FROM system.configs
WHERE "group" IN ('query', 'cache', 'meta', 'storage')
LIMIT 35;
```

```text
+---------+-----------------------------------+-----------------------------------+
| group   | name                              | value                             |
+---------+-----------------------------------+-----------------------------------+
| query   | admin_api_address                 | 127.0.0.1:8080                    |
| query   | cluster_id                        | default                           |
| query   | data_retention_time_in_days_max   | 90                                |
| query   | enable_python_udf_external_access | false                             |
| query   | enable_udf_python_script          | true                              |
| query   | enable_udf_server                 | false                             |
| query   | flight_api_address                | 127.0.0.1:9090                    |
| query   | http_handler_host                 | 127.0.0.1                         |
| query   | http_handler_port                 | 8000                              |
| query   | http_handler_result_timeout_secs  | 60                                |
| query   | max_active_sessions               | 256                               |
| query   | max_memory_limit_enabled          | true                              |
| query   | max_query_log_size                | 10000                             |
| query   | max_running_queries               | 8                                 |
| query   | max_server_memory_usage           | 0                                 |
| query   | metric_api_address                | 127.0.0.1:7070                    |
| query   | mysql_handler_host                | 127.0.0.1                         |
| query   | mysql_handler_port                | 3307                              |
| query   | presign_download.enabled          | true                              |
| query   | presign_download.max_expire_secs  | 0                                 |
| query   | presign_upload.enabled            | true                              |
| query   | presign_upload.max_expire_secs    | 0                                 |
| query   | shutdown_wait_timeout_ms          | 5000                              |
| query   | tenant_id                         | default                           |
| cache   | data_cache_key_reload_policy      | reset                             |
| cache   | data_cache_storage                | none                              |
| cache   | disk.data_max_ratio               | 70                                |
| cache   | disk.index_max_ratio              | 20                                |
| cache   | disk.max_bytes                    | null                              |
| cache   | disk.meta_max_ratio               | 10                                |
| cache   | disk.path                         | ./.databend/_cache                |
| cache   | meta_service_caches               | "user","setting","cluster_node"   |
| cache   | shared_memory_enabled             | true                              |
| meta    | client_timeout_in_second          | 4                                 |
| storage | type                              | fs                                |
+---------+-----------------------------------+-----------------------------------+
```
