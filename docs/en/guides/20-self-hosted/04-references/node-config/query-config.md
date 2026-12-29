---
title: Query Configurations
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

This page describes the Query node configurations available in the [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) configuration file.

- Some parameters listed in the table below may not be present in [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml). If you require these parameters, you can manually add them to the file.

- You can find [sample configuration files](https://github.com/databendlabs/databend/tree/main/scripts/ci/deploy/config) on GitHub that set up Databend for various deployment environments. These files were created for internal testing ONLY. Please do NOT modify them for your own purposes. But if you have a similar deployment, it is a good idea to reference them when editing your own configuration files.

## [query] Section

The following is a list of the parameters available within the [query] section:

| Parameter                       | Description                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| max_active_sessions             | Maximum number of active sessions. Defaults to `256`.                                                       |
| shutdown_wait_timeout_ms        | Graceful shutdown timeout in milliseconds. Defaults to `5000`.                                              |
| flight_api_address              | IP address and port for internal cluster shuffle RPC. Defaults to `127.0.0.1:9090`. |
| admin_api_address               | Address for the Admin REST API. Defaults to `127.0.0.1:8080`.                                               |
| metric_api_address              | Address for the Metrics REST API. Defaults to `127.0.0.1:7070`.                                             |
| mysql_handler_host              | Hostname for the MySQL query handler.                                                                       |
| mysql_handler_port              | Port for the MySQL query handler. Defaults to `3307`.                                                       |
| http_handler_host               | Hostname for the HTTP API query handler.                                                                    |
| http_handler_port               | Port for the HTTP API query handler. Defaults to `8000`.                                                    |
| tenant_id                       | Default tenant ID.                                                                                          |
| cluster_id                      | Default cluster ID.                                                                                         |
| max_memory_limit_enabled        | Enforces the node-level memory limit. Defaults to `true`.                                                   |
| max_server_memory_usage         | Node memory limit in bytes. `0` (default) automatically uses `80%` of machine or cgroup memory.             |
| table_engine_memory_enabled     | Flag to enable the Memory table engine. Defaults to `true`.                                                 |
| max_running_queries             | Maximum number of queries that can execute simultaneously. Defaults to `8` (`0` means unlimited).           |
| data_retention_time_in_days_max | Upper limit for the `data_retention_time_in_days` setting. Defaults to `90` days.                           |
| tls_key_exchange_groups         | TLS key exchange groups, in client preference order. Defaults to `["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]`. See [TLS Policy](#tls-policy). |
| tls_min_protocol_version        | Minimum TLS protocol version: `"1.2"` or `"1.3"`. Defaults to `"1.2"`. See [TLS Policy](#tls-policy).       |

### TLS Policy

`tls_key_exchange_groups` and `tls_min_protocol_version` control the TLS connections of the Query node, both as a server and as a client. These are the default values:

```toml
[query]
tls_key_exchange_groups = ["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]
tls_min_protocol_version = "1.2"
```

- **Upgrade**: No action is necessary. With the defaults, peers that support ML-KEM negotiate post-quantum key exchange. All other peers connect as before.
- **Supported groups**: `X25519MLKEM768`, `secp256r1MLKEM768`, `MLKEM768`, `MLKEM1024`, `X25519`, `secp256r1` (or `P-256`), and `secp384r1` (or `P-384`). Names are not case-sensitive.
- **Group order**: The order applies only when Databend is the TLS client. When Databend is the server, the list only limits which groups are accepted.
- **Invalid values**: The Query node does not start if a value is invalid. Examples are an unknown group, a duplicate group, or an empty list. The ML-KEM groups require TLS 1.3. If the list contains only ML-KEM groups, set `tls_min_protocol_version` to `"1.3"`.
- **Configuration method**: Use the configuration file, not command-line flags. An older Query binary ignores an unknown configuration field and logs a warning, but it does not start with an unknown flag.

To apply a stricter policy, remove the groups that you do not want to allow. This example removes the 256-bit curves:

```toml
[query]
tls_key_exchange_groups = ["X25519MLKEM768", "secp384r1"]
```

With this policy, peers that support neither `X25519MLKEM768` nor P-384 cannot connect. Check your peers before you apply it. For example, make sure that a server accepts P-384:

```shell
openssl s_client -connect host:443 -groups P-384
```

:::note
These settings do not apply to the following components yet:

- Iceberg Glue and S3 Tables catalogs ([#21631](https://github.com/databendlabs/databend/issues/21631)).
- `databend-meta`, which always uses the default values ([#21632](https://github.com/databendlabs/databend/issues/21632)). If the Query node connects to `databend-meta` over TLS, keep at least one default group in the list.
:::

### TLS

Configure listener and inter-node TLS in `[query]`. PEM private keys support PKCS#8, PKCS#1, and SEC1 (`BEGIN EC PRIVATE KEY`) formats:

| Parameter | Description |
|-----------|-------------|
| `http_handler_tls_server_cert` / `http_handler_tls_server_key` | PEM certificate and private key for serving the HTTP Query API over HTTPS. |
| `mysql_tls_server_cert` / `mysql_tls_server_key` | PEM certificate and private key for TLS connections on the MySQL listener. |
| `api_tls_server_cert` / `api_tls_server_key` | PEM certificate and private key for the Admin REST API over HTTPS. |
| `rpc_tls_server_cert` / `rpc_tls_server_key` | PEM certificate and private key for inter-node Flight RPC (`rpc_tls_query_server_root_ca_cert` and `rpc_tls_query_service_domain_name` configure peer verification). |
| `tls_min_protocol_version` | Minimum TLS protocol version for node TLS connections: `"1.2"` (default) or `"1.3"`. |
| `tls_key_exchange_groups` | Enabled key-exchange groups (default `["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]`). Peers supporting ML-KEM negotiate hybrid post-quantum `X25519MLKEM768` automatically. |

`tls_min_protocol_version` and `tls_key_exchange_groups` are not yet applied to Iceberg Glue and S3 Tables catalogs.

### Remote UDF Servers

These parameters belong in `[query]`. Use the same policy on every Query node:

| Parameter | Description |
|---|---|
| enable_udf_server | Enables remote Arrow Flight UDF servers. Defaults to `false`. |
| udf_server_allow_insecure | Permits non-HTTPS remote UDF server connections. Defaults to `false`. |
| udf_server_allow_list | List of allowed server URLs, compared by host. Defaults to `[]`. |

For a UDF without `EXTERNAL_ACCESS_INTEGRATIONS`, the target must match the config allow list. An empty list rejects the target.

For a UDF with explicit integrations, a nonempty config list remains an operator host limit. The target must pass that list and the SQL host/port rules. An empty config list delegates destination control for integration-bound UDFs to tenant SQL policy administrators. It does not disable the `enable_udf_server` or TLS checks.

For SQL setup and the trust boundary, see [External Access Integrations](/guides/security/external-access-integration).

### Script UDF Resources

These node configuration options belong in `[query]`, not `[query.settings]`. Query-owned scalar Python workers and automatic worker-capacity selection were introduced in v1.2.955. Since v1.2.957, local Python UDFs and UDAFs use the mandatory OS sandbox described in [CREATE SCALAR FUNCTION](/sql/sql-commands/ddl/udf/ddl-create-function#python).

| Parameter | Default | Description |
|-----------|---------|-------------|
| `enable_udf_python_script` | `true` | Allows local Python scripts, including aggregates. |
| `enable_udf_sandbox` | `false` | Routes scalar Python functions to an external sandbox service. Python UDAFs are rejected in that mode. This does not disable the local OS sandbox. |
| `python_udf_max_workers` | `0` | Node worker capacity. `0` uses `query.num_cpus`, or available CPU parallelism if `num_cpus = 0`. |
| `python_udf_max_workers_per_tenant` | `0` | Tenant capacity on this node. `0` inherits the node capacity. |
| `python_udf_max_workers_per_query` | `0` | Maximum resident workers for a query. `0` uses `M + P - 1`, where `M` is its local runtime count and `P` is effective parallelism. |
| `python_udf_max_queued_queries` | `128` | Maximum admission waiters. Must be positive. |
| `python_udf_queue_timeout_secs` | `60` | Admission wait timeout in seconds. Must be positive. |
| `python_udf_execution_timeout_secs` | `300` | Timeout of each worker request, including interpreter startup on the first request. Must be positive. |
| `python_udf_worker_idle_timeout_secs` | `300` | Idle timeout for extra workers. Keeps one minimum worker per runtime; it does not expire busy workers. Must be positive. |
| `python_udf_pip_only_binary` | `true` | Installs wheels only. `false` permits source-distribution build scripts on the query node, outside the worker sandbox. |
| `udf_script_memory_limit_mb` | `1024` | JavaScript heap per runtime and WASM linear memory per instance, in MiB. `0` means unlimited. Does not limit Python worker memory. |
| `udf_script_execution_timeout_secs` | `300` | JavaScript operation deadline, including module initialization and conversion. `0` means unlimited. Not enforced for WASM. |

Python capacities are local-node limits, not warehouse-wide limits. Nonzero configured worker limits must satisfy `query <= tenant <= node`. Effective parallelism follows SQL `max_threads`, bounded by node and tenant capacity. One minimum worker is admitted per registered runtime; additional workers grow on demand. A query budget that cannot fit its minimum runtimes fails instead of waiting forever.

The Python request timeout is not a total SQL timeout. The normal query timeout still controls total execution. Cancellation or a failed/timed-out worker request poisons that runtime; batches are not retried automatically. Query completion terminates its workers. Workers are never shared with a later query.

Process counts and request timeouts do not provide OS-enforced Python memory or CPU budgets. Worker memory is outside the query allocator. Use explicit smaller worker capacities for memory-heavy packages and separate OS resource controls. JavaScript and WASM run in-process; WASM has no execution timeout, and neither engine observes cancellation during a running call.

### Local Python UDF External Access

| Parameter | Description |
|---|---|
| enable_python_udf_external_access | Allows integration-bound HTTP(S) from local Python UDFs. Defaults to `false`. Set it in `[query]` on every executing node. It does not enable native sockets or change UDF execution routing. |

The existing `udf_server_allow_list` also supplies the operator hostname limit for this access. A nonempty list and tenant `HOST_PORT` rules must both authorize the target. With an empty list, tenant rules can select public destinations after opt-in. Non-public IPs require an exact operator IP-literal entry; a hostname entry alone is insufficient. Tenant rules must still authorize the port.

This option is independent of remote UDF transport flags. Python workers still require the enforced Linux sandbox and explicit integration bindings. See [Local Python UDF Access](/guides/security/external-access-integration#local-python-udf-access) for SQL setup, revocation, and endpoint trust limits.

### [query.users] Section

The following is a list of the parameters available within the [[query.users]] section. For more information about configuring admin users, see [Configuring Admin Users](../admin-users.md).

| Parameter   | Description                                                                     |
| ----------- | ------------------------------------------------------------------------------- |
| name        | User name.                                                                      |
| auth_type   | Authentication type (e.g., no_password, double_sha1_password, sha256_password). |
| auth_string | Authentication string (e.g., SHA-1 or SHA-256 hash of the password).            |

### [query.presign_upload] and [query.presign_download] Sections

Control [`PRESIGN`](/sql/sql-commands/ddl/stage/presign) and [`GET_PRESIGNED_URL()`](/sql/sql-functions/other-functions/get-presigned-url) URL generation on the Query node (`GET_PRESIGNED_URL()` follows `[query.presign_download]`).

```toml
[query.presign_upload]
enabled = true
max_expire_secs = 0

[query.presign_download]
enabled = true
max_expire_secs = 0
```

| Parameter | Default | Description |
|-----------|---------|-------------|
| `enabled` | `true` | Allows SQL `PRESIGN UPLOAD` or `PRESIGN DOWNLOAD` / `GET_PRESIGNED_URL()` on this node. Set to `false` to reject that direction. |
| `max_expire_secs` | `0` | Positive values set both the default expiration (when omitted) and the maximum lifetime allowed. `0` keeps the `3600`-second default with no server cap. |

### [query.settings] Section

Configure node-level (`LOCAL`) overrides for [SQL system settings](/sql/sql-reference/system-tables/system-settings). Node-level settings take precedence over `SET GLOBAL` (except `enterprise_license`), while session `SET` and per-query `SETTINGS (...)` override them.

You can also pass any string or numeric setting through a `QUERY_SETTINGS_<SETTING_NAME>` environment variable (for example, `QUERY_SETTINGS_MAX_THREADS=16`).

| Parameter                       | Description                                                                                                                                                                                                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| aggregate_spilling_memory_ratio | Controls the threshold for spilling data to disk during aggregation operations. When memory usage exceeds this percentage of the total available memory, data will be spilled to the spill storage to avoid memory exhaustion. Example: if set to 60, spilling occurs when memory usage exceeds 60%. |
| join_spilling_memory_ratio      | Controls the threshold for spilling data to disk during join operations. When memory usage exceeds this percentage of the total available memory, data will be spilled to the spill storage to avoid memory exhaustion. Example: if set to 60, spilling occurs when memory usage exceeds 60%.        |

## [task] Section

Use the [task] section to enable private task support for self-hosted deployments:

```toml
[task]
on = true
```

Private task support requires an Enterprise Edition license with the `private_task` feature.

:::note
When private task is enabled, `cloud_control_grpc_server_address` in the [query] section must be empty. Otherwise, Databend Query cannot start.
:::

| Parameter | Description                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| on        | Enables private task scheduling and execution on Databend Query nodes. Defaults to `false`.                      |

## [lineage] Section

Data lineage is an [Enterprise Edition feature](/guides/self-hosted/editions/enterprise/features). Self-hosted deployments require an enterprise or trial license.

Use the `[lineage]` section to capture and persist object-level and column-level data lineage:

```toml
[lineage]
on = true
# retention = 720
```

Configure the same values on every Query node and restart the nodes after changing the configuration.

| Parameter | Description |
|-----------|-------------|
| on | Enables lineage capture and persistence. Defaults to `false`. |
| retention | Optional retention period for DML lineage, in hours. If omitted, lineage is retained permanently. |

For usage instructions, see [Data Lineage](/guides/data-management/data-lineage#enable-data-lineage).

## [log] Section

This section can include these subsections: [log.file], [log.stderr], [log.query], [log.tracing], and [log.history].

### [log.file] Section

The following is a list of the parameters available within the [log.file] section:

| Parameter | Description                                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on        | Enables or disables file logging. Defaults to `true`.                                                                                                                                       |
| dir       | Path to store log files.                                                                                                                                                                    |
| level     | Log level, following [env_logger](https://docs.rs/env_logger/latest/env_logger/) syntax: `error`, `warn`, `info`, `debug`, `trace`, `off`. Defaults to `WARN,databend=DEBUG,openraft=DEBUG` (`WARN` in `databend-query.toml`). |
| format    | Log format: `text` or `json`. Defaults to `text`.                                                                                                                                                                               |
| limit     | Determines the maximum number of log files to be retained. Defaults to `48`.                                                                                                                                                    |

### [log.stderr] Section

The following is a list of the parameters available within the [log.stderr] section:

| Parameter | Description                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| on        | Enables or disables stderr logging. Defaults to `true`.                                                                                                      |
| level     | Log level, following [env_logger](https://docs.rs/env_logger/latest/env_logger/) syntax: `error`, `warn`, `info`, `debug`, `trace`, `off`. Defaults to `WARN`. |
| format    | Log format: `text` or `json`. Defaults to `text`.                                                                                                            |

### [log.query] Section

The following is a list of the parameters available within the [log.query] section:

| Parameter | Description                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| on        | Enables logging query execution details to the `query-details` folder in the log directory. Defaults to `false`.                     |

### [log.tracing] Section

The following is a list of the parameters available within the [log.tracing] section:

| Parameter         | Description                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| capture_log_level | Sets the log level (DEBUG, TRACE, INFO, WARN, or ERROR) for capturing traces during execution.                                                                |
| on                | Controls whether tracing is enabled. Default value is 'false' for disabled. Set to 'true' to enable tracing.                                                  |
| otlp_endpoint     | Specifies the OpenTelemetry Protocol (OTLP) endpoint for tracing. Defaults to `http://127.0.0.1:4317`, but you can replace it with the desired OTLP endpoint. |

### [log.history] Section

The following is a list of the parameters available within the [log.history] section:

| Parameter          | Description                                                                                                                                                                                                                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on                 | Enables or disables the history logging feature. Defaults to false. Set to true to enable history tables.                                                                                                                                                                                           |
| log_only           | Bool: true/false. Nodes with enabled will delegate transformation tasks to other nodes, reducing their own workload.                                                                                                                                                                                                  |
| interval           | Specifies the interval (in seconds) at which the history log is flushed. Defaults to 2.                                                                                                                                                                                                             |
| stage_name         | Specifies the name of the staging area that temporarily holds log data before it is finally copied into the table. Defaults to a unique value to avoid conflicts.                                                                                                                                   |
| level              | Sets the log level (`DEBUG`, `TRACE`, `INFO`, `WARN`, or `ERROR`) for history logging. Defaults to `INFO`.                                                                                                                                                                                        |
| retention_interval | The interval (in hours) at which the retention process is triggered to check if need to clean up old data. Defaults to `24`.                                                                                                                                                                      |
| tables             | Specifies which history tables to enable and their retention policies. This is an array of objects, each with `table_name` (the name of the history table) and `retention` (the retention period in hours for that table).                                                                        |
| storage_on         | Enables dedicated storage (`[log.history.storage]`) for history tables. Defaults to `false`. Must be set to `true` for `[log.history.storage]` to take effect.                                                                                                                                    |
| storage            | Dedicated storage configuration (`[log.history.storage]`) for history tables, using the same format as `[storage]`. Takes effect only when `storage_on = true`; otherwise history tables use the main `[storage]` configuration.                                                                  |

`tables` are an array of objects, each object has two parameters:
| Parameter | Description |
| --------- | ----------- |
| table_name | The name of the history table. (currently supported: `log_history`, `profile_history`, `query_history`, `login_history`, `access_history`, `lineage_history`) |
| retention | The retention period in hours for that table. |
Note: `log_history` table is enabled by default.

When `storage_on = true` and `[log.history.storage]` is configured, the original default history tables are dropped and recreated with the new storage configuration. All nodes under the same tenant must use the same storage configuration to ensure consistency.

## [meta] Section

The following is a list of the parameters available within the [meta] section:

| Parameter                    | Description                                                                                                                                                                                                                                                                                                           |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| username                     | The username used to connect to the Meta service. Default: "root".                                                                                                                                                                                                                                                    |
| password                     | The password used to connect to the Meta service. Databend recommends using the environment variable META_PASSWORD to provide the password. Default: "root".                                                                                                                                                          |
| endpoints                    | Sets one or more meta server endpoints that this query server can connect to. For robust connection to Meta, include multiple meta servers within the cluster as backups if possible. Example: ["192.168.0.1:9191", "192.168.0.2:9191"]. Default: ["0.0.0.0:9191"].                                                   |
| client_timeout_in_second     | Sets the wait time (in seconds) before terminating an attempt to connect to a meta server. Built-in default: `4` (`10` in the sample `databend-query.toml`).                                                                                                                                                         |
| auto_sync_interval           | Sets how often (in seconds) this query server syncs endpoints from the meta cluster (`grpc_api_advertise_host:grpc-api-port`). Set to `0` to disable periodic sync. Built-in default: `0` (`60` in the sample `databend-query.toml`).                                                                                |
| unhealth_endpoint_evict_time | Internal time (in seconds) for not querying an unhealthy meta node endpoint. Default: 120.                                                                                                                                                                                                                            |

## [storage] Section

The following is a list of the parameters available within the [storage] section:

| Parameter                            | Description                                                                                                                                                                                                                            |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| type                                 | The type of object or distributed storage used. Valid values: `s3`, `azblob`, `gcs`, `oss`, `obs`, `cos`, `webhdfs`.                                                                                                                   |
| num_cpus                             | The minimum number of worker threads for the query runtime. Databend uses the largest of this value, half of the CPU cores, and 2. Default: `0`.                                                                                       |
| allow_insecure                       | Allows SQL statements to use insecure external storage. Default: `false`. See [External Storage Access Control](#external-storage-access-control).                                                                                     |
| endpoint_url_policy                  | Sets how Databend validates the endpoint URL of external storage in SQL statements. Valid values: `permissive`, `strict`, `allowlist`. Default: `permissive`. See [External Storage Access Control](#external-storage-access-control). |
| endpoint_url_allowed_hosts           | Host names that the endpoint URL policy allows. Use an exact host name or a wildcard such as `*.example.com`. A wildcard matches subdomains only. Default: `[]`.                                                                       |
| endpoint_url_allowed_cidrs           | IP addresses or CIDR blocks that the endpoint URL policy allows. Default: `[]`.                                                                                                                                                        |
| endpoint_url_blocked_hosts           | Host names that the endpoint URL policy rejects. Use an exact host name or a wildcard such as `*.example.com`. This list has priority over the allow lists. Default: `[]`.                                                             |
| endpoint_url_blocked_cidrs           | IP addresses or CIDR blocks that the endpoint URL policy rejects. This list has priority over the allow lists. Default: `[]`.                                                                                                          |
| stage_path_traversal_policy          | Controls stage paths that contain parent directory components (`../`). `disable` rejects these paths for read and write. `enable` allows them for read and write. `readonly` allows read and rejects write. Default: `disable`.        |
| disable_config_load                  | Stops Databend from loading S3 credentials from environment variables, shared configuration files, and web identity token files. Default: `false`.                                                                                     |
| disable_instance_profile             | Stops Databend from loading S3 credentials from the instance profile (instance metadata service). Default: `false`.                                                                                                                    |
| `storage_retry_timeout`              | _(in seconds)_ Retries an OpenDAL read/write operation if it exceeds this threshold. Default: `10`.                                                                                                                                    |
| `storage_retry_io_timeout`           | _(in seconds)_ Retries an OpenDAL HTTP request if it exceeds this threshold. Default: `60`.                                                                                                                                            |
| `storage_pool_max_idle_per_host`     | Maximum connection pool size per host. Default: unlimit.                                                                                                                                                                               |
| `storage_connect_timeout`            | _(in seconds)_ TCP connection timeout. Default: `30`.                                                                                                                                                                                  |
| `storage_tcp_keepalive`              | _(in seconds)_ TCP keepalive duration. Default: None.                                                                                                                                                                                  |
| `storage_max_concurrent_io_requests` | Maximum number of concurrent I/O requests. Default: unlimit.                                                                                                                                                                           |

### External Storage Access Control

The parameters `allow_insecure`, `endpoint_url_policy`, and the `endpoint_url_*` lists control the external storage that users can access with SQL statements. External storage includes these locations:

- Locations in `CREATE STAGE` and `CREATE CONNECTION`.
- URI locations in `SELECT` and `COPY INTO`, including an inline `CONNECTION`.
- Locations and endpoints in Iceberg/Paimon catalogs, Iceberg tables, and `ALTER DATABASE`.
- Existing external stages that a query uses.

These parameters do not apply to the storage that you configure for Databend in the `[storage]` section.

#### allow_insecure

Databend considers these locations insecure:

- An endpoint URL that does not start with `https://`.
- An FTP endpoint that does not start with `ftps://`.

If `allow_insecure` is `false`, Databend rejects an insecure location before it connects to the endpoint. The error message is:

```text
insecure storage s3 is not allowed, set storage.allow_insecure to enable it
```

Set `allow_insecure` to `true` only if users must access external storage that does not use HTTPS, for example a MinIO server without TLS.

#### endpoint_url_policy

| Value        | Behavior                                                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `permissive` | Rejects only the hosts and addresses in the block lists. For loopback, private, link-local, and metadata addresses, Databend writes a warning to the log. |
| `strict`     | Rejects loopback, private, link-local, multicast, unspecified, and cloud metadata addresses. Hosts and addresses in the allow lists are permitted.        |
| `allowlist`  | Rejects all endpoints that are not in `endpoint_url_allowed_hosts` or `endpoint_url_allowed_cidrs`. This includes public addresses.                       |

Databend applies this policy independently of `allow_insecure`. In `strict` and `allowlist` modes, Databend resolves the host name and checks the resolved IP addresses. Databend sends the request to the checked addresses and does not follow HTTP redirects.

The allow lists and the block lists match the host name or the IP address. They do not check the port. If you allow a host, users can access all ports on that host.

The following example allows only an internal MinIO server over HTTP:

```toml
[storage]
allow_insecure = true
endpoint_url_policy = "allowlist"
endpoint_url_allowed_hosts = ["minio.internal"]
```

Run MinIO on a dedicated host. Use a firewall to limit the outbound traffic of the Query node to the MinIO port.

Restart the Query node after you change these parameters. To see the current values, run this query:

```sql
SELECT * FROM system.configs WHERE "group" = 'storage';
```

### [storage.s3] Section

The following is a list of the parameters available within the [storage.s3] section:

| Parameter                 | Description                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket                    | The name of your Amazon S3-like storage bucket.                                                                                                                                                   |
| endpoint_url              | The URL endpoint for the S3-like storage service. Defaults to "https://s3.amazonaws.com".                                                                                                         |
| access_key_id             | The access key ID for authenticating with the storage service.                                                                                                                                    |
| secret_access_key         | The secret access key for authenticating with the storage service.                                                                                                                                |
| enable_virtual_host_style | A boolean flag indicating whether to enable virtual host-style addressing.                                                                                                                        |
| external_id               | External ID for authentication.                                                                                                                                                                   |
| master_key                | Master key for authentication.                                                                                                                                                                    |
| region                    | The region for the S3-like storage service.                                                                                                                                                       |
| role_arn                  | ARN (Amazon Resource Name) for authentication.                                                                                                                                                    |
| root                      | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`.                            |
| security_token            | Security token for authentication.                                                                                                                                                                |
| storage_class             | The S3 storage class for Fuse table data. Valid values: `standard`, `intelligent_tiering`. Default: `standard`. Some S3-compatible services, such as MinIO, do not support `intelligent_tiering`. |

### [storage.azblob] Section

The following is a list of the parameters available within the [storage.azblob] section:

| Parameter    | Description                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| endpoint_url | The URL endpoint for Azure Blob Storage (e.g., `https://<your-storage-account-name>.blob.core.windows.net)`.                                                           |
| container    | The name of your Azure storage container.                                                                                                                              |
| account_name | The name of your Azure storage account.                                                                                                                                |
| account_key  | The account key for authenticating with Azure Blob Storage.                                                                                                            |
| root         | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`. |

### [storage.gcs] Section

The following is a list of the parameters available within the [storage.gcs] section:

| Parameter    | Description                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket       | The name of your Google Cloud Storage bucket.                                                                                                                          |
| endpoint_url | The URL endpoint for Google Cloud Storage. Default: `https://storage.googleapis.com`.                                                                                  |
| credential   | The base64 encoded service account key file for Google Cloud Storage authentication.                                                                                   |
| root         | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`. |

To get the `credential`, you could follow the topic [Create a service account key](https://cloud.google.com/iam/docs/keys-create-delete#creating)
from the Google documentation to create and download a service account key file. After downloading the service account key file, you could
convert it into a base64 string via the following command:

```
base64 -i <path-to-your-key-file> -o ~/Desktop/base64-encoded-key.txt
```

### [storage.oss] Section

The following is a list of the parameters available within the [storage.oss] section:

| Parameter                     | Description                                                                                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket                        | The name of your Alibaba Cloud OSS bucket.                                                                                                                             |
| endpoint_url                  | The URL endpoint for Alibaba Cloud OSS.                                                                                                                                |
| access_key_id                 | The access key ID for authenticating with Alibaba Cloud OSS.                                                                                                           |
| access_key_secret             | The access key secret for authenticating with Alibaba Cloud OSS.                                                                                                       |
| presign_endpoint_url          | The URL endpoint for presigned operations with Alibaba Cloud OSS.                                                                                                      |
| role_arn                      | The ARN of the RAM role that Databend assumes to access Alibaba Cloud OSS.                                                                                             |
| server_side_encryption        | The server-side encryption method for Alibaba Cloud OSS.                                                                                                               |
| server_side_encryption_key_id | The KMS key ID for server-side encryption with Alibaba Cloud OSS.                                                                                                      |
| root                          | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`. |

### [storage.obs] Section

The following is a list of the parameters available within the [storage.obs] section:

| Parameter         | Description                                                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket            | The name of your Huawei Cloud OBS bucket.                                                                                                                              |
| endpoint_url      | The URL endpoint for Huawei Cloud OBS.                                                                                                                                 |
| access_key_id     | The access key ID for authenticating with Huawei Cloud OBS.                                                                                                            |
| secret_access_key | The secret access key for authenticating with Huawei Cloud OBS.                                                                                                        |
| root              | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`. |

### [storage.cos] Section

The following is a list of the parameters available within the [storage.cos] section:

| Parameter    | Description                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket       | The name of your Tencent Cloud Object Storage (COS) bucket.                                                                                                            |
| endpoint_url | The URL endpoint for Tencent COS (optional).                                                                                                                           |
| secret_id    | The secret ID for authenticating with Tencent COS.                                                                                                                     |
| secret_key   | The secret key for authenticating with Tencent COS.                                                                                                                    |
| root         | Specifies a directory within the bucket from which Databend will operate. Example: if a bucket's root directory has a folder called `myroot`, then `root = "myroot/"`. |

### [storage.webhdfs] Section

The following is a list of the parameters available within the [storage.webhdfs] section:

| Parameter          | Description                                                                            |
| ------------------ | -------------------------------------------------------------------------------------- |
| endpoint_url       | The URL endpoint for the WebHDFS service.                                              |
| root               | The directory in HDFS from which Databend will operate.                                |
| delegation         | The delegation token for authentication with WebHDFS.                                  |
| user_name          | The user name for WebHDFS requests.                                                    |
| disable_list_batch | Set it to `true` if the HDFS service does not support batch listing. Default: `false`. |

## [cache] Section

The following is a list of the parameters available within the [cache] section:

| Parameter                  | Description                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| data_cache_storage         | Storage backend for the unified disk cache: `"none"` (disabled, default) or `"disk"`.                                                                                     |
| data_cache_key_reload_policy | Disk cache startup policy: `"reset"` (clears cached entries on restart, default) or `"fuzzy"` (reloads cached entries within configured capacities).                    |
| shared_memory_enabled      | Enables the shared in-memory cache across metadata, indexes, and decoded data pools. Defaults to `true`.                                                                  |
| meta_service_caches        | Meta-service objects watched and cached locally on the Query node. Defaults to `["user", "setting", "cluster_node"]` (supports `"ownership"` when ownership cache is needed). |
| iceberg_table_meta_count   | Number of Iceberg table metadata entries to cache. Set to `0` to disable. Defaults to `1024`.                                                                             |

### [cache.disk] Section

The following is a list of the parameters available within the [cache.disk] section:

| Parameter       | Description                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| path            | Directory where disk cache files are stored. Defaults to `./.databend/_cache` (`/var/lib/databend/cache` in `databend-query.toml`).                                                                                                      |
| max_bytes       | Maximum disk cache budget in bytes. When unset, Databend sizes the budget automatically at startup from available space on the filesystem under `<path>/<tenant>` (`5%` below `watermark_ratio`, capped at `1 TiB`). Set an explicit value when multiple nodes share a filesystem. |
| watermark_ratio | Disk block and inode usage watermark percentage (`90` by default; capped at `95` when `max_bytes` is auto-sized) above which background eviction triggers.                                                                               |

<h3 id="unified-disk-cache">Unified Disk Cache</h3>

The disk cache uses a single byte budget for metadata, indexes, and data. It requires an Enterprise Edition build and `data_cache_storage = "disk"`. The default `data_cache_storage = "none"` keeps it disabled.

```toml
[cache]
data_cache_storage = "disk"

[cache.disk]
path = "/data/cache"
# Optional: omit max_bytes to auto-size from the filesystem under path
max_bytes = 107374182400
meta_max_ratio = 10
index_max_ratio = 20
data_max_ratio = 70
```

The example sets an explicit `100 GiB` budget and divides it using pool weights (separate from memory cache pool ratios under `[cache]`):

| Parameter in `[cache.disk]` | Default | Purpose |
|----------------------------|---------|---------|
| meta_max_ratio | 10 | Metadata, including snapshots, segments, and index metadata. |
| index_max_ratio | 20 | Index data, including Bloom filters and inverted, vector, and spatial index data. |
| data_max_ratio | 70 | Raw column data and other cache-enabled Parquet reads. |

Ratios are weights whose sum need not equal `100`. A zero ratio disables that pool; at least one ratio must be nonzero. Decoded columns and decoded HNSW indexes remain memory-only. Stage tables and `COPY` bypass this disk cache.

Use [SYSTEM$SET_CACHE_CAPACITY](/sql/sql-functions/table-functions/set-cache-capacity#disk-cache-controls) for runtime pool limits and disk-kind switches. See [system.caches](/sql/sql-reference/system-tables/system-caches#disk-cache-statistics) for monitoring.

## [spill] Section

Databend can spill intermediate data to reduce memory pressure.

### Default Spill Storage Backend (No Extra Config)

- Backend: same as the main [storage].
- Prefix: `_query_spill/` (under the configured `root`).
- Location: for object storage (S3/Azure/GCS/...), `<bucket>/<root>/_query_spill/`.
- Also used as fallback when local disk spill is enabled.

### Local Disk Spill (With Fallback)

- Writes spill files to local disk first.
- Falls back to the spill storage backend (default or [spill.storage]) when local quota is exhausted or disk is too full.

| Parameter                                  | Description                                                                                                                                                                                                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| spill_local_disk_path                      | Specifies the directory path where spilled data will be stored on the local disk. Leave it empty to disable local disk spill.                                                                                                                                            |
| spill_local_disk_reserved_space_percentage | Defines the percentage of disk space that will be reserved and not used for spill. This prevents spill operations from completely filling the disk and ensures system stability. Default: `10`.                                                                          |
| spill_local_disk_max_bytes                 | Sets the maximum number of bytes allowed for spilling data to the local disk. When the local spill quota is exhausted, new spill operations automatically fall back to the spill storage backend (default or [spill.storage]), ensuring queries continue without interruption. Default: unlimited. |

**Example (Local Disk Spill):**

```toml
[spill]
spill_local_disk_path = "/data/spill"
spill_local_disk_reserved_space_percentage = 10.0
spill_local_disk_max_bytes = 53687091200
```

### Dedicated Spill Storage Backend (Separate From Data)

- Configure via [spill.storage].
- Affects spill files only (including local-disk fallback target); does not change where table data is stored.
- Still uses the `_query_spill/` prefix under the configured `root`.

| Parameter | Description                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| type      | Specifies the storage type. Available options: `s3`, `azblob`, `gcs`, `oss`, `obs`, `cos`, etc. (same as the [storage] section). |

### [spill.storage.s3] Section (S3 Remote Storage)

Same parameters as [storage.s3 Section](#storages3-section).

- Prefix: `_query_spill/` (under `root`).
- AWS S3: spill objects use `STANDARD` storage class.

**Example (Dedicated S3 Spill Backend):**

```toml
[spill.storage]
type = "s3"

[spill.storage.s3]
bucket = "my-spill-bucket"
region = "us-west-2"
access_key_id = "your-access-key"
secret_access_key = "your-secret-key"
root = "spill/"
```
