---
title: 查询配置
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

本页介绍 [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 配置文件中可用的 Query 节点配置。

- 下表中列出的某些参数可能未出现在 [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 中。如需使用这些参数，可手动将其添加到文件。

- 你可在 GitHub 上找到[示例配置文件](https://github.com/databendlabs/databend/tree/main/scripts/ci/deploy/config)，这些文件为不同部署环境配置了 Databend。它们仅用于内部测试，请勿直接修改。若你的部署场景类似，可参考这些文件编辑自己的配置。

## [query] 部分

[query] 部分可用参数如下：

| 参数 | 描述 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| max_active_sessions | 最大活跃会话数，默认为 `256`。 |
| shutdown_wait_timeout_ms | 优雅停机等待超时时间（毫秒），默认为 `5000`。 |
| flight_api_address | 集群内部 Shuffle RPC 监听的 IP 地址与端口，默认为 `127.0.0.1:9090`。 |
| admin_api_address | Admin REST API 地址，默认为 `127.0.0.1:8080`。 |
| metric_api_address | Metrics REST API 地址，默认为 `127.0.0.1:7070`。 |
| mysql_handler_host | MySQL 查询处理器主机名。 |
| mysql_handler_port | MySQL 查询处理器端口，默认为 `3307`。 |
| http_handler_host | HTTP API 查询处理器主机名。 |
| http_handler_port | HTTP API 查询处理器端口，默认为 `8000`。 |
| tenant_id | 默认租户 ID。 |
| cluster_id | 默认集群 ID。 |
| max_memory_limit_enabled | 是否启用节点级内存上限保护，默认为 `true`。 |
| max_server_memory_usage | 节点最大可用内存（字节）。`0`（默认）表示自动按机器或 cgroup 可用内存的 `80%` 计算。 |
| table_engine_memory_enabled | 是否启用 Memory 表引擎，默认为 `true`。 |
| max_running_queries | 可同时执行的最大查询数，默认为 `8`，`0` 表示无限制。 |
| data_retention_time_in_days_max | 设置 `data_retention_time_in_days` 的上限，默认为 `90` 天。 |
| tls_key_exchange_groups | TLS 密钥交换组，按客户端偏好顺序排列，默认为 `["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]`。请参见 [TLS 策略](#tls-policy)。 |
| tls_min_protocol_version | 最低 TLS 协议版本，可选 `"1.2"` 或 `"1.3"`，默认为 `"1.2"`。请参见 [TLS 策略](#tls-policy)。 |

<a id="tls-policy"></a>

### TLS 策略

`tls_key_exchange_groups` 和 `tls_min_protocol_version` 控制 Query 节点作为服务端和客户端时的 TLS 连接。默认值如下：

```toml
[query]
tls_key_exchange_groups = ["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]
tls_min_protocol_version = "1.2"
```

- **升级**：无需任何操作。使用默认值时，支持 ML-KEM 的对端会协商后量子密钥交换，其他对端的连接方式保持不变。
- **支持的密钥交换组**：`X25519MLKEM768`、`secp256r1MLKEM768`、`MLKEM768`、`MLKEM1024`、`X25519`、`secp256r1`（或 `P-256`）和 `secp384r1`（或 `P-384`）。名称不区分大小写。
- **顺序**：仅当 Databend 作为 TLS 客户端时，顺序才生效。作为服务端时，该列表只限制可接受的密钥交换组。
- **无效值**：如果配置值无效，Query 节点将无法启动，例如存在未知的组、重复的组或列表为空。ML-KEM 组需要 TLS 1.3。如果列表中只有 ML-KEM 组，请将 `tls_min_protocol_version` 设为 `"1.3"`。
- **配置方式**：请使用配置文件，不要使用命令行参数。旧版本的 Query 会忽略未知的配置字段并输出警告，但遇到未知的命令行参数时无法启动。

如需更严格的策略，请从列表中移除不允许的密钥交换组。以下示例移除了 256 位曲线：

```toml
[query]
tls_key_exchange_groups = ["X25519MLKEM768", "secp384r1"]
```

使用该策略后，既不支持 `X25519MLKEM768` 也不支持 P-384 的对端将无法连接。请在应用前检查对端。例如，确认服务端是否接受 P-384：

```shell
openssl s_client -connect host:443 -groups P-384
```

:::note
以下组件暂不受这些配置控制：

- Iceberg Glue 和 S3 Tables Catalog（[#21631](https://github.com/databendlabs/databend/issues/21631)）。
- `databend-meta`，始终使用默认值（[#21632](https://github.com/databendlabs/databend/issues/21632)）。如果 Query 节点通过 TLS 连接 `databend-meta`，请在列表中至少保留一个默认的密钥交换组。
:::

### TLS 配置

在 `[query]` 中配置客户端监听器与节点间通信的 TLS。PEM 私钥支持 PKCS#8、PKCS#1 与 SEC1（`BEGIN EC PRIVATE KEY`）格式：

| 参数 | 说明 |
|------|------|
| `http_handler_tls_server_cert` / `http_handler_tls_server_key` | HTTP 查询接口的 HTTPS PEM 证书与私钥路径。 |
| `mysql_tls_server_cert` / `mysql_tls_server_key` | MySQL 协议监听器的 TLS PEM 证书与私钥路径。 |
| `api_tls_server_cert` / `api_tls_server_key` | Admin REST API 的 HTTPS PEM 证书与私钥路径。 |
| `rpc_tls_server_cert` / `rpc_tls_server_key` | 节点间 Flight RPC 的 PEM 证书与私钥路径（配合 `rpc_tls_query_server_root_ca_cert` 与 `rpc_tls_query_service_domain_name` 校验对端证书）。 |
| `tls_min_protocol_version` | 节点 TLS 连接的最低协议版本：`"1.2"`（默认）或 `"1.3"`。 |
| `tls_key_exchange_groups` | 允许的密钥交换算法组，默认 `["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]`。对端支持 ML-KEM 时默认自动协商混合后量子 `X25519MLKEM768`。 |

注：Iceberg 的 Glue 与 S3 Tables Catalog 暂未应用 `tls_min_protocol_version` 与 `tls_key_exchange_groups`。

<a id="remote-udf-servers"></a>

### 远程 UDF 服务器

这些参数属于 `[query]`。请在每个 Query 节点上使用相同策略：

| 参数 | 说明 |
|---|---|
| enable_udf_server | 启用远程 Arrow Flight UDF 服务器，默认为 `false`。 |
| udf_server_allow_insecure | 允许非 HTTPS 的远程 UDF 服务器连接，默认为 `false`。 |
| udf_server_allow_list | 允许的服务器 URL 列表，按主机比较，默认为 `[]`。 |

未指定 `EXTERNAL_ACCESS_INTEGRATIONS` 的 UDF，目标必须匹配配置 allow list。列表为空时拒绝该目标。

显式引用 integration 的 UDF，仍受非空配置列表的 operator 主机限制。目标必须同时通过配置列表和 SQL 主机/端口规则。空配置列表表示将 integration 绑定 UDF 的目标控制权交给租户 SQL 策略管理员，不会取消 `enable_udf_server` 或 TLS 检查。

SQL 配置与信任边界见[外部访问集成](/guides/security/external-access-integration)。

<a id="script-udf-resources"></a>

### 脚本 UDF 资源

以下节点配置属于 `[query]`，不是 `[query.settings]`。查询专属的 Python 标量 Worker 和自动 Worker 容量选择在 v1.2.955 中引入。从 v1.2.957 开始，本地 Python UDF 和 UDAF 使用 [CREATE SCALAR FUNCTION](/sql/sql-commands/ddl/udf/ddl-create-function#python) 中描述的强制 OS 沙箱。

| 参数 | 默认值 | 说明 |
|-----------|---------|-------------|
| `enable_udf_python_script` | `true` | 允许本地 Python 脚本，包括聚合函数。 |
| `enable_udf_sandbox` | `false` | 将 Python 标量函数路由到外部沙箱服务。此模式下拒绝 Python UDAF。此设置不会禁用本地 OS 沙箱。 |
| `python_udf_max_workers` | `0` | 节点 Worker 容量。`0` 使用 `query.num_cpus`；若 `num_cpus = 0`，则使用可用 CPU 并行度。 |
| `python_udf_max_workers_per_tenant` | `0` | 此节点上的租户容量。`0` 继承节点容量。 |
| `python_udf_max_workers_per_query` | `0` | 单次查询的驻留 Worker 上限。`0` 使用 `M + P - 1`，其中 `M` 为本地运行时数量，`P` 为有效并行度。 |
| `python_udf_max_queued_queries` | `128` | 最大准入等待数量，必须为正数。 |
| `python_udf_queue_timeout_secs` | `60` | 准入等待超时，单位为秒，必须为正数。 |
| `python_udf_execution_timeout_secs` | `300` | 每个 Worker 请求的超时，包括首次请求的解释器启动时间，必须为正数。 |
| `python_udf_worker_idle_timeout_secs` | `300` | 额外 Worker 的空闲超时。每个运行时保留一个最小 Worker；不会使忙碌 Worker 过期。必须为正数。 |
| `python_udf_pip_only_binary` | `true` | 只安装 wheel。`false` 允许源码分发包在 Query 节点上、Worker 沙箱之外执行构建脚本。 |
| `udf_script_memory_limit_mb` | `1024` | 每个 JavaScript 运行时的堆限制和每个 WASM 实例的线性内存限制，单位为 MiB。`0` 表示无限制。不限制 Python Worker 内存。 |
| `udf_script_execution_timeout_secs` | `300` | JavaScript 操作截止时间，包括模块初始化和转换。`0` 表示无限制。不对 WASM 强制执行。 |

Python 容量是单节点限制，不是整个计算集群的限制。非零配置的 Worker 限制必须满足 `query <= tenant <= node`。有效并行度遵循 SQL `max_threads`，并受节点和租户容量约束。每个已注册运行时准入一个最小 Worker；额外 Worker 按需增长。若查询预算无法容纳最小运行时数量，则会失败，而不是无限等待。

Python 请求超时不是整个 SQL 的超时。普通查询超时仍控制总执行时间。取消或失败/超时的 Worker 请求会使该运行时失效；批次不会自动重试。查询完成后会终止其 Worker。Worker 永远不会被后续查询共享。

进程数量和请求超时不提供 OS 强制执行的 Python 内存或 CPU 预算。Worker 内存不计入查询分配器。对于内存密集型包，请显式设置较小的 Worker 容量，并使用独立的 OS 资源控制。JavaScript 和 WASM 在进程内运行；WASM 没有执行超时，且这两个引擎都不会在运行中的调用内响应取消。

### 本地 Python UDF 外部访问

| 参数 | 说明 |
|---|---|
| enable_python_udf_external_access | 允许本地 Python UDF 通过 integration 发起 HTTP(S) 请求。默认为 `false`。请在每个执行节点的 `[query]` 中设置。它不启用原生 socket，也不改变 UDF 执行路由。 |

原有的 `udf_server_allow_list` 同时作为此访问的 operator 主机限制。非空列表和租户 `HOST_PORT` 规则必须同时允许目标。列表为空时，租户规则可在 operator 启用此功能后选择公网目标。非公网 IP 需要 operator 添加精确的 IP 字面量；仅列出主机名不够。租户规则仍需授权端口。

此选项独立于远程 UDF 传输开关。Python worker 仍需强制执行的 Linux 沙箱和显式 integration 绑定。SQL 配置、撤销方式和端点信任限制见[本地 Python UDF 访问](/guides/security/external-access-integration#本地-python-udf-访问)。

### [query.users] 部分

[[query.users]] 部分可用参数如下。有关管理员用户配置的更多信息，请参见[配置管理员用户](../admin-users.md)。

| 参数 | 描述 |
| ----------- | ------------------------------------------------------------------------------- |
| name | 用户名。 |
| auth_type | 认证类型（如 no_password、double_sha1_password、sha256_password）。 |
| auth_string | 认证字符串（如密码的 SHA-1 或 SHA-256 哈希）。 |

### [query.presign_upload] 与 [query.presign_download] 部分

在 Query 节点上控制 [`PRESIGN`](/sql/sql-commands/ddl/stage/presign) 与 [`GET_PRESIGNED_URL()`](/sql/sql-functions/other-functions/get-presigned-url) 的预签名策略（`GET_PRESIGNED_URL()` 遵循 `[query.presign_download]`）。

```toml
[query.presign_upload]
enabled = true
max_expire_secs = 0

[query.presign_download]
enabled = true
max_expire_secs = 0
```

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `enabled` | `true` | 是否允许在该节点执行 `PRESIGN UPLOAD` 或 `PRESIGN DOWNLOAD` / `GET_PRESIGNED_URL()`；设为 `false` 将拒绝对应方向的预签名请求。 |
| `max_expire_secs` | `0` | 设为正整数时，同时作为省略有效期时的默认值以及允许的最大有效期上限；`0` 保持 `3600` 秒默认值且不设服务端上限。 |

### [query.settings] 部分

用于配置节点级（`LOCAL`）的 [SQL 系统设置](/sql/sql-reference/system-tables/system-settings)覆盖值。节点级设置优先级高于 `SET GLOBAL`（仅 `enterprise_license` 例外），低于会话 `SET` 与单查询 `SETTINGS (...)`。

任何字符串或数值型设置也可通过 `QUERY_SETTINGS_<SETTING_NAME>` 环境变量传入（例如 `QUERY_SETTINGS_MAX_THREADS=16`）。

| 参数 | 描述 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| aggregate_spilling_memory_ratio | 聚合操作触发落盘（Spill）的内存阈值百分比。当内存使用超过总可用内存的该百分比时，数据将溢出到 Spill 存储以避免内存耗尽。例如设为 60，则内存使用超过 60% 时触发溢出。 |
| join_spilling_memory_ratio | Join 操作触发落盘（Spill）的内存阈值百分比。当内存使用超过总可用内存的该百分比时，数据将溢出到 Spill 存储以避免内存耗尽。例如设为 60，则内存使用超过 60% 时触发溢出。 |

## [task] 部分

在私有化部署中，可使用 [task] 部分启用私有化 Task：

```toml
[task]
on = true
```

私有化 Task 需要带有 `private_task` 功能的企业版 License。

:::note
启用私有化 Task 时，[query] 部分中的 `cloud_control_grpc_server_address` 必须为空，否则 Databend Query 将无法启动。
:::

| 参数 | 描述 |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on | 是否在 Databend Query 节点上启用私有化 Task 调度与执行，默认为 `false`。 |

## [lineage] 部分

数据血缘是[企业版功能](/guides/self-hosted/editions/enterprise/features)。私有化部署需要企业版或试用版许可证。

使用 `[lineage]` 配置捕获并持久化对象级和列级数据血缘：

```toml
[lineage]
on = true
# retention = 720
```

请在所有 Query 节点上使用相同配置，并在修改配置后重启节点。

| 参数 | 描述 |
|------|------|
| on | 是否启用血缘捕获和持久化，默认为 `false`。 |
| retention | 可选的 DML 血缘保留时长，单位为小时。省略时永久保留血缘。 |

有关使用方法，请参见[数据血缘](/guides/data-management/data-lineage#enable-data-lineage)。

## [log] 部分

该部分可包含以下子部分：[log.file]、[log.stderr]、[log.query]、[log.tracing] 和 [log.history]。

### [log.file] 部分

[log.file] 部分可用参数如下：

| 参数 | 描述 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on | 是否启用文件日志，默认为 `true`。 |
| dir | 日志文件存储路径。 |
| level | 日志级别，遵循 [env_logger](https://docs.rs/env_logger/latest/env_logger/) 语法：`error`、`warn`、`info`、`debug`、`trace`、`off`。内置默认为 `WARN,databend=DEBUG,openraft=DEBUG`（示例 `databend-query.toml` 中为 `WARN`）。 |
| format | 日志格式：`text` 或 `json`，默认为 `text`。 |
| limit | 保留的最大日志文件数，默认为 `48`。 |

### [log.stderr] 部分

[log.stderr] 部分可用参数如下：

| 参数 | 描述 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on | 是否启用 stderr 日志，默认为 `true`。 |
| level | 日志级别，遵循 [env_logger](https://docs.rs/env_logger/latest/env_logger/) 语法：`error`、`warn`、`info`、`debug`、`trace`、`off`。默认为 `WARN`。 |
| format | 日志格式：`text` 或 `json`，默认为 `text`。 |

### [log.query] 部分

[log.query] 部分可用参数如下：

| 参数 | 描述 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on | 是否将查询执行详情记录到日志目录的 `query-details` 文件夹，默认为 `false`。 |

### [log.tracing] 部分

[log.tracing] 部分可用参数如下：

| 参数 | 描述 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| capture_log_level | 执行期间捕获追踪的日志级别（DEBUG、TRACE、INFO、WARN 或 ERROR）。 |
| on | 是否启用追踪，默认为 `false`，设为 `true` 启用。 |
| otlp_endpoint | 用于追踪的 OpenTelemetry Protocol（OTLP）端点，默认为 `http://127.0.0.1:4317`，可替换为所需端点。 |

### [log.history] 部分

[log.history] 部分可用参数如下：

| 参数 | 描述 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| on | 是否启用历史日志功能，默认为 false，设为 true 启用历史表。 |
| log_only | 启用后，节点将转换任务委托给其他节点，减轻自身负载。 |
| interval | 历史日志刷新的间隔（秒），默认为 2。 |
| stage_name | 临时保存日志数据的暂存区名称，默认为唯一值以避免冲突。 |
| level | 历史日志的日志级别（`DEBUG`、`TRACE`、`INFO`、`WARN` 或 `ERROR`），默认为 `INFO`。 |
| retention_interval | 触发保留流程检查并清理旧数据的间隔（小时），默认为 `24`。 |
| tables | 指定要启用的历史表及其保留策略。该数组中的每个对象包含 `table_name`（历史表名）和 `retention`（该表的保留时长，单位小时）。 |
| storage_on | 是否为历史表启用独立存储（`[log.history.storage]`），默认为 `false`。必须设为 `true`，`[log.history.storage]` 配置才会生效。 |
| storage | 历史表的独立存储配置（`[log.history.storage]`），格式与 `[storage]` 相同。仅在 `storage_on = true` 时生效，否则沿用主 `[storage]` 配置。 |

`tables` 为对象数组，每个对象包含两个参数：
| 参数 | 描述 |
| --------- | ----------- |
| table_name | 历史表名（当前支持：`log_history`、`profile_history`、`query_history`、`login_history`、`access_history`、`lineage_history`） |
| retention | 该表的保留时长（小时）。 |
注意：`log_history` 表默认启用。

启用 `storage_on = true` 并配置 `[log.history.storage]` 后，原有默认历史表会被删除并以新存储配置重建。同一租户下的所有节点必须使用相同的存储配置以保证一致性。

## [meta] 部分

[meta] 部分可用参数如下：

| 参数 | 描述 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| username | 连接 Meta 服务的用户名，默认为 "root"。 |
| password | 连接 Meta 服务的密码。建议使用环境变量 META_PASSWORD 提供，默认为 "root"。 |
| endpoints | 查询服务器可连接的 meta 服务器端点列表。为提升连接可靠性，建议列出集群内多个 meta 服务器作为备份。示例：["192.168.0.1:9191", "192.168.0.2:9191"]，默认为 ["0.0.0.0:9191"]。 |
| client_timeout_in_second | 连接 Meta 服务器的超时时间（秒）。内置默认值为 `4`（示例 `databend-query.toml` 中为 `10`）。 |
| auto_sync_interval | 查询节点自动从 Meta 集群同步 `grpc_api_advertise_host:grpc-api-port` 端点列表的间隔（秒）。设为 `0` 禁用定期同步；内置默认值为 `0`（示例 `databend-query.toml` 中为 `60`）。 |
| unhealth_endpoint_evict_time | 内部不再向不健康 meta 节点端点查询的时间（秒），默认为 120。 |

## [storage] 部分

[storage] 部分可用参数如下：

| 参数 | 描述 |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| type | 对象存储或分布式存储类型，可选值：`s3`、`azblob`、`gcs`、`oss`、`obs`、`cos`、`webhdfs`。 |
| num_cpus | 查询运行时的最少工作线程数。Databend 取该值、CPU 核数的一半和 2 三者中的最大值。默认为 `0`。 |
| allow_insecure | 允许 SQL 语句访问不安全的外部存储。默认为 `false`。参见[外部存储访问控制](#external-storage-access-control)。 |
| endpoint_url_policy | 设置 Databend 如何校验 SQL 语句中外部存储的 endpoint URL。可选值：`permissive`、`strict`、`allowlist`。默认为 `permissive`。参见[外部存储访问控制](#external-storage-access-control)。 |
| endpoint_url_allowed_hosts | endpoint URL 策略允许的主机名。可以写精确主机名，也可以写 `*.example.com` 这样的通配符，通配符只匹配子域名。默认为 `[]`。 |
| endpoint_url_allowed_cidrs | endpoint URL 策略允许的 IP 地址或 CIDR 网段。默认为 `[]`。 |
| endpoint_url_blocked_hosts | endpoint URL 策略拒绝的主机名。可以写精确主机名，也可以写 `*.example.com` 这样的通配符。该列表优先于允许列表。默认为 `[]`。 |
| endpoint_url_blocked_cidrs | endpoint URL 策略拒绝的 IP 地址或 CIDR 网段。该列表优先于允许列表。默认为 `[]`。 |
| stage_path_traversal_policy | 控制 stage 路径中的上级目录（`../`）。`disable` 读写都拒绝；`enable` 读写都允许；`readonly` 允许读、拒绝写。默认为 `disable`。 |
| disable_config_load | 禁止 Databend 从环境变量、共享配置文件和 Web Identity Token 文件加载 S3 凭据。默认为 `false`。 |
| disable_instance_profile | 禁止 Databend 从实例配置文件（实例元数据服务）加载 S3 凭据。默认为 `false`。 |
| `storage_retry_timeout` | _（秒）_ OpenDAL 读写操作超时后的重试阈值，默认为 `10`。 |
| `storage_retry_io_timeout` | _（秒）_ OpenDAL HTTP 请求超时后的重试阈值，默认为 `60`。 |
| `storage_pool_max_idle_per_host` | 每主机最大连接池大小，默认为无限制。 |
| `storage_connect_timeout` | _（秒）_ TCP 连接超时，默认为 `30`。 |
| `storage_tcp_keepalive` | _（秒）_ TCP keepalive 持续时间，默认为无。 |
| `storage_max_concurrent_io_requests` | 最大并发 I/O 请求数，默认为无限制。 |

### 外部存储访问控制 {/* #external-storage-access-control */}

`allow_insecure`、`endpoint_url_policy` 和 `endpoint_url_*` 列表控制用户能通过 SQL 语句访问哪些外部存储。外部存储包括：

- `CREATE STAGE` 和 `CREATE CONNECTION` 中的位置。
- `SELECT` 和 `COPY INTO` 中的 URI 位置，包括内联的 `CONNECTION`。
- Iceberg/Paimon Catalog、Iceberg 表和 `ALTER DATABASE` 中的位置与端点。
- 查询使用的已有外部 stage。

这些参数不影响你在 `[storage]` 部分为 Databend 自身配置的存储。

#### allow_insecure

Databend 认为以下位置不安全：

- 不以 `https://` 开头的 endpoint URL。
- 不以 `ftps://` 开头的 FTP endpoint。

`allow_insecure` 为 `false` 时，Databend 会在连接 endpoint 之前拒绝不安全的位置，报错信息为：

```text
insecure storage s3 is not allowed, set storage.allow_insecure to enable it
```

只有在用户必须访问不使用 HTTPS 的外部存储时，才把 `allow_insecure` 设为 `true`，例如没有启用 TLS 的 MinIO。

#### endpoint_url_policy

| 取值 | 行为 |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `permissive` | 只拒绝拒绝列表中的主机和地址。对于回环、私网、链路本地和元数据地址，Databend 会在日志中记录警告。 |
| `strict` | 拒绝回环、私网、链路本地、组播、未指定地址和云元数据地址。允许列表中的主机和地址除外。 |
| `allowlist` | 拒绝所有不在 `endpoint_url_allowed_hosts` 或 `endpoint_url_allowed_cidrs` 中的 endpoint，公网地址也会被拒绝。 |

该策略与 `allow_insecure` 分别检查。在 `strict` 和 `allowlist` 模式下，Databend 会解析主机名并检查解析出的 IP 地址，然后只向已检查的地址发送请求，并且不跟随 HTTP 重定向。

允许列表和拒绝列表只匹配主机名或 IP 地址，不检查端口。允许某个主机后，用户可以访问该主机上的所有端口。

以下示例只允许通过 HTTP 访问内网的 MinIO：

```toml
[storage]
allow_insecure = true
endpoint_url_policy = "allowlist"
endpoint_url_allowed_hosts = ["minio.internal"]
```

请将 MinIO 部署在独立的主机上，并用防火墙限制 Query 节点的出站流量，只允许访问 MinIO 的端口。

修改这些参数后，需要重启 Query 节点。执行以下查询可以查看当前取值：

```sql
SELECT * FROM system.configs WHERE "group" = 'storage';
```

### [storage.s3] 部分

[storage.s3] 部分可用参数如下：

| 参数 | 描述 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket | 类 Amazon S3 存储桶名称。 |
| endpoint_url | 类 S3 存储服务的 URL 端点，默认为 "https://s3.amazonaws.com"。 |
| access_key_id | 存储服务认证所需的 Access Key ID。 |
| secret_access_key | 存储服务认证所需的 Secret Access Key。 |
| enable_virtual_host_style | 是否启用虚拟主机风格寻址的布尔标志。 |
| external_id | 认证用的 External ID。 |
| master_key | 认证用的主密钥。 |
| region | 类 S3 存储服务的区域。 |
| role_arn | 认证用的 ARN（Amazon Resource Name）。 |
| root | 指定桶内 Databend 操作的目录。示例：若桶根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |
| security_token | 认证用的安全令牌。 |
| storage_class | Fuse 表数据使用的 S3 存储类别，可选值：`standard`、`intelligent_tiering`，默认为 `standard`。部分 S3 兼容服务（如 MinIO）不支持 `intelligent_tiering`。 |

### [storage.azblob] 部分

[storage.azblob] 部分可用参数如下：

| 参数 | 描述 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| endpoint_url | Azure Blob Storage 的 URL 端点，如 `https://<your-storage-account-name>.blob.core.windows.net`。 |
| container | Azure 存储容器名称。 |
| account_name | Azure 存储账户名称。 |
| account_key | Azure Blob Storage 认证用的账户密钥。 |
| root | 指定容器内 Databend 操作的目录。示例：若容器根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |

### [storage.gcs] 部分

[storage.gcs] 部分可用参数如下：

| 参数 | 描述 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket | Google Cloud Storage 桶名称。 |
| endpoint_url | Google Cloud Storage 的 URL 端点，默认为 `https://storage.googleapis.com`。 |
| credential | 用于 GCS 认证的 base64 编码服务账户密钥文件。 |
| root | 指定桶内 Databend 操作的目录。示例：若桶根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |

获取 `credential` 的方法：按 Google 文档[创建服务账户密钥](https://cloud.google.com/iam/docs/keys-create-delete#creating)生成并下载密钥文件，然后执行：

```
base64 -i <path-to-your-key-file> -o ~/Desktop/base64-encoded-key.txt
```

将其转为 base64 字符串。

### [storage.oss] 部分

[storage.oss] 部分可用参数如下：

| 参数 | 描述 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket | 阿里云 OSS 桶名称。 |
| endpoint_url | 阿里云 OSS 的 URL 端点。 |
| access_key_id | 阿里云 OSS 认证用的 Access Key ID。 |
| access_key_secret | 阿里云 OSS 认证用的 Access Key Secret。 |
| presign_endpoint_url | 阿里云 OSS 预签名操作的 URL 端点。 |
| role_arn | Databend 访问阿里云 OSS 时扮演的 RAM 角色 ARN。 |
| server_side_encryption | 阿里云 OSS 的服务端加密方式。 |
| server_side_encryption_key_id | 阿里云 OSS 服务端加密使用的 KMS 密钥 ID。 |
| root | 指定桶内 Databend 操作的目录。示例：若桶根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |

### [storage.obs] 部分

[storage.obs] 部分可用参数如下：

| 参数              | 描述                                          |
| ----------------- | --------------------------------------------- |
| bucket            | 华为云 OBS 桶名称。                           |
| endpoint_url      | 华为云 OBS 的 URL 端点。                      |
| access_key_id     | 用于华为云 OBS 认证的 Access Key ID。         |
| secret_access_key | 用于华为云 OBS 认证的 Secret Access Key。     |
| root              | 指定桶内 Databend 操作的目录。示例：若桶根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |

### [storage.cos] 部分

[storage.cos] 部分可用参数如下：

| 参数 | 描述 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bucket | 腾讯云 COS 桶名称。 |
| endpoint_url | 腾讯云 COS 的 URL 端点（可选）。 |
| secret_id | 腾讯云 COS 认证用的 Secret ID。 |
| secret_key | 腾讯云 COS 认证用的 Secret Key。 |
| root | 指定桶内 Databend 操作的目录。示例：若桶根目录有 `myroot` 文件夹，则 `root = "myroot/"`。 |

### [storage.webhdfs] 部分

[storage.webhdfs] 部分可用参数如下：

| 参数 | 描述 |
| ------------------ | ---------------------------------------------- |
| endpoint_url | WebHDFS 服务的 URL 端点。 |
| root | Databend 在 HDFS 中操作的目录。 |
| delegation | WebHDFS 认证用的委托令牌（delegation token）。 |
| user_name | WebHDFS 请求使用的用户名。 |
| disable_list_batch | HDFS 服务不支持批量列举时设为 `true`，默认为 `false`。 |

## [cache] 部分

[cache] 部分可用参数如下：

| 参数 | 描述 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| data_cache_storage | 统一磁盘缓存后端：`"none"`（默认禁用）或 `"disk"`（启用磁盘缓存）。 |
| data_cache_key_reload_policy | 重启时的磁盘缓存加载策略：`"reset"`（默认，重启时清空旧缓存）或 `"fuzzy"`（在配置容量范围内重新加载已有缓存项）。 |
| shared_memory_enabled | 是否启用跨元数据、索引与解码列缓冲池的共享内存缓存，默认为 `true`。 |
| meta_service_caches | Query 节点在本地订阅并缓存的 Meta 对象类型，默认为 `["user", "setting", "cluster_node"]`（按需支持 `"ownership"`）。 |
| iceberg_table_meta_count | 缓存的 Iceberg 表元数据条目数量，设为 `0` 禁用，默认为 `1024`。 |

### [cache.disk] 部分

[cache.disk] 部分可用参数如下：

| 参数 | 描述 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| path | 磁盘缓存文件存储路径，默认为 `./.databend/_cache`（示例 `databend-query.toml` 中为 `/var/lib/databend/cache`）。 |
| max_bytes | 磁盘缓存总字节预算。未显式设置时，节点启动会自动按 `<path>/<tenant>` 所在文件系统的可用空间定容（保留在 `watermark_ratio` 下方 `5%`，上限 `1 TiB`）。多个节点共享同一文件系统时请显式指定固定值。 |
| watermark_ratio | 触发后台淘汰的磁盘块与 inode 使用率水位百分比（默认 `90`；自动定容模式下上限为 `95`）。 |

<h3 id="unified-disk-cache">统一磁盘缓存</h3>

磁盘缓存使用统一的字节预算管理元数据、索引和数据缓存，需使用企业版构建并配置 `data_cache_storage = "disk"`（默认的 `data_cache_storage = "none"` 保持禁用）。

```toml
[cache]
data_cache_storage = "disk"

[cache.disk]
path = "/data/cache"
# 可选：省略 max_bytes 时将根据 path 所在磁盘容量自动定容
max_bytes = 107374182400
meta_max_ratio = 10
index_max_ratio = 20
data_max_ratio = 70
```

此示例显式配置了 `100 GiB` 预算，并按下列权重分配各缓存池（与 `[cache]` 中的内存池比例相互独立）：

| `[cache.disk]` 中的参数 | 默认值 | 用途 |
|------------------------|--------|------|
| meta_max_ratio | 10 | 元数据，包括快照、Segment 和索引元数据。 |
| index_max_ratio | 20 | 索引数据，包括 Bloom Filter、倒排索引、向量索引和空间索引数据。 |
| data_max_ratio | 70 | 原始列数据及其他启用缓存的 Parquet 读取。 |

比例为相对权重，总和不必为 `100`；比例为 `0` 会禁用对应池，至少一个比例须非零。解码后的列和 HNSW 索引仍仅缓存在内存中。Stage 表和 `COPY` 绕过此磁盘缓存。

运行时池容量和磁盘缓存类型开关见 [SYSTEM$SET_CACHE_CAPACITY](/sql/sql-functions/table-functions/set-cache-capacity#disk-cache-controls)。监控方式见 [system.caches](/sql/sql-reference/system-tables/system-caches#disk-cache-statistics)。

## [spill] 部分

Databend 支持将中间计算数据落盘（Spill），从而降低内存压力。

### 默认溢出存储（零配置）

- **存储介质**：与主数据存储（即 `[storage]` 配置）一致。
- **路径前缀**：`_query_spill/`（位于配置的 `root` 目录下）。
- **完整路径**：对于对象存储（S3/Azure/GCS 等），路径为 `<bucket>/<root>/_query_spill/`。
- **作为回退**：当启用本地磁盘溢出时，会自动作为回退存储使用。

### 本地磁盘溢出（支持自动降级）

- 优先将溢出数据写入本地磁盘。
- 当本地磁盘配额耗尽或空间不足时，自动降级至溢出存储后端（默认存储或 `[spill.storage]`）。

| 参数                                         | 描述                                                                                                                                                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| spill_local_disk_path                      | 本地磁盘上用于存储溢出数据的目录路径。留空则表示禁用本地磁盘溢出功能。                                                                                                                                                                                                     |
| spill_local_disk_reserved_space_percentage | 本地磁盘保留空间百分比（不用于溢出）。用于防止磁盘被写满，保障系统稳定性。默认值：`10`（即保留 10%）。                                                                                                                                                                                   |
| spill_local_disk_max_bytes                 | 允许溢出到本地磁盘的最大字节数。当达到此上限时，后续的溢出操作会自动降级至溢出存储后端（默认存储或 `[spill.storage]`），确保查询任务不会中断。默认值：无限制（`unlimited`）。                                                                                                                                   |

**示例（本地磁盘溢出）：**

```toml
[spill]
spill_local_disk_path = "/data/spill"
spill_local_disk_reserved_space_percentage = 10.0
spill_local_disk_max_bytes = 53687091200
```

### 独立溢出存储配置（与主数据分离）

- 通过 `[spill.storage]` 进行配置。
- 仅影响溢出文件（含本地溢出的回退目标）；**不改变**表数据的存储位置。
- 依然使用 `_query_spill/` 作为路径前缀（位于该配置的 `root` 目录下）。

| 参数   | 描述                                                                                      |
| ---- | --------------------------------------------------------------------------------------- |
| type | 存储类型。可选值：`s3`、`azblob`、`gcs`、`oss`、`obs`、`cos` 等（与 `[storage]` 部分一致）。 |

### [spill.storage.s3] 部分（S3 远程存储）

参数配置与 [storage.s3 部分](#storages3-部分) 完全一致。

- **前缀**：`_query_spill/`（位于 `root` 下）。
- **AWS S3**：溢出对象将使用 `STANDARD` 存储类型。

**示例（独立 S3 溢出存储后端）：**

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
