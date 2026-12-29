---
title: Meta 配置
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

本页介绍 [databend-meta.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-meta.toml) 配置文件中可用的 Meta 节点配置项。

```toml title='databend-meta.toml'
# Usage:
# databend-meta -c databend-meta.toml

admin_api_address       = "0.0.0.0:28002"
grpc_api_address        = "0.0.0.0:9191"
# 请修改为 databend-query 节点可访问的 IP 或主机名
grpc_api_advertise_host = "localhost"

[log.file]
level  = "WARN"
format = "text"
dir    = "/var/log/databend"

[raft_config]
id                  = 0
raft_dir            = "/var/lib/databend/raft"
raft_api_port       = 28004
raft_listen_host    = "0.0.0.0"
raft_advertise_host = "localhost"
single              = true
```

- 未在 `databend-meta.toml` 中显式列出的参数将使用内置默认值；如需自定义，可手动添加到配置文件中。
- 更多部署拓扑示例可参考 [`scripts/ci/deploy/config`](https://github.com/databendlabs/databend/tree/main/scripts/ci/deploy/config)。

## 通用参数

以下顶层参数需放在 `databend-meta.toml` 中任何 `[section]` 段落之前：

| 参数 | 说明 |
|------|------|
| `admin_api_address` | Admin HTTP API 监听的 IP 地址与端口。默认值：`"127.0.0.1:28002"`。 |
| `admin_tls_server_cert` | 为 Admin HTTP API 启用 HTTPS 时的 PEM 服务端证书路径。 |
| `admin_tls_server_key` | Admin HTTP API TLS 证书对应的私钥文件路径。 |
| `grpc_api_address` | Meta gRPC 服务监听的 IP 地址与端口。默认值：`"127.0.0.1:9191"`。 |
| `grpc_api_advertise_host` | 向 `databend-query` 客户端广播的主机名或 IP（用于同步 Meta 集群节点列表）。 |
| `grpc_api_max_message_size` | MetaService gRPC 单条消息最大字节数。默认值：`33554432`（`32 MiB`）。 |
| `grpc_tls_server_cert` | gRPC TLS 服务端证书文件路径。 |
| `grpc_tls_server_key` | gRPC TLS 服务端私钥文件路径。 |

:::tip
启用 `admin_tls_server_cert` 与 `admin_tls_server_key` 后，使用 `databend-metactl` 访问 Admin API 时请同时传入 `--admin-tls-ca-cert <ca.pem>` 与 `--admin-tls-domain-name <server-name>` 以通过 HTTPS 连接。
:::

## TLS 策略 {/* #tls-policy */}

这些顶层配置项适用于启用了 TLS 的 Meta gRPC、Raft 和 Admin HTTPS 连接。不修改这些配置时，Meta 沿用原有策略：

```toml
tls_key_exchange_groups = ["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]
tls_min_protocol_version = "1.2"
```

| 配置项 | 环境变量 | 命令行参数 |
|--------|----------|------------|
| `tls_key_exchange_groups` | `METASRV_TLS_KEY_EXCHANGE_GROUPS` | `--tls-key-exchange-groups` |
| `tls_min_protocol_version` | `METASRV_TLS_MIN_PROTOCOL_VERSION` | `--tls-min-protocol-version` |

通过环境变量或命令行参数指定密钥交换组时，用逗号分隔组名。命令行参数优先于环境变量，环境变量优先于配置文件。运行 `databend-meta --cmd show-config` 可查看生效的配置。

- Meta 作为 TLS 客户端时，列表顺序代表其偏好。作为 TLS 服务端时，Meta 只接受列表中的组，并按客户端的顺序选择。
- 将最低版本设为 `"1.3"` 即可要求使用 TLS 1.3。列表中只有 ML-KEM 组时，必须将最低版本设为 `"1.3"`。支持的组及其别名见 [Query 节点 TLS 策略](./query-config.md#tls-policy)。
- 配置值无效时，Meta 无法启动。收紧策略前，请确认客户端和 Raft 对端至少支持一个共同的密钥交换组和 TLS 版本。

## [admin_auth] 部分

使用 `Authorization: Bearer <token>` 对除 `/v1/health` 以外的所有 Admin HTTP API 路径进行鉴权。该段落仅支持在 `databend-meta.toml` 文件中配置（不提供命令行参数，避免 Token 出现在进程参数列表中）。

```toml
[admin_auth]
strict = false

[[admin_auth.tokens]]
name  = "ops"
token = "<至少 32 个可见 ASCII 字符>"
```

| 参数 | 说明 |
|------|------|
| `strict` | 设为 `false` 时仅在灰度上线阶段记录未携带有效 Token 的请求而不拒绝；设为 `true` 时对缺少合法 Bearer Token 的请求返回 `401 Unauthorized`。 |
| `[[admin_auth.tokens]]` | 允许的 Token 列表。每项包含 `name`（在日志和监控指标中展示的标识名，替代明文密钥）和 `token`（长度至少 `32` 个可见 ASCII 字符，例如通过 `openssl rand -hex 32` 生成；不得与 gRPC 密码或 Raft 密钥相同）。 |

## [grpc_auth] 部分

配置 Meta gRPC 客户端握手认证（对应 Query 节点 `[meta]` 中的 `username` 与 `password`）：

```toml
[grpc_auth]
strict = true

[[grpc_auth.credentials]]
username = "root"
password = "<strong-password>"
```

| 参数 | 说明 |
|------|------|
| `strict` | 设为 `true` 时拒绝未提供密码或密码校验失败的 gRPC 连接。 |
| `[[grpc_auth.credentials]]` | 允许的 `username` 与 `password` 凭证对列表。 |

## [log] 部分

### [log.file] 部分

| 参数 | 说明 |
|------|------|
| `on` | 是否启用文件日志。默认值：`true`。 |
| `level` | 日志过滤级别。内置默认值：`"Warn,databend_=Info,openraft=Info"`（示例 `databend-meta.toml` 中为 `"WARN"`）。 |
| `dir` | 日志文件输出目录。默认值：`"./.databend/logs"`。 |
| `format` | 日志输出格式（`"text"` 或 `"json"`）。默认值：`"text"`。 |
| `limit` | 保留的滚动日志文件最大数量。默认值：`48`。 |

### [log.stderr] 部分

| 参数 | 说明 |
|------|------|
| `on` | 是否启用标准错误流（stderr）日志。默认值：`false`。 |
| `level` | 日志过滤级别。默认值：`"Warn,databend_=Info,openraft=Info"`。 |
| `format` | 日志输出格式（`"text"` 或 `"json"`）。默认值：`"text"`。 |

## [raft_config] 部分

| 参数 | 说明 |
|------|------|
| `id` | Raft 集群内唯一的节点数值 ID。 |
| `raft_dir` | 本地存放 Raft WAL 与状态机快照的目录。 |
| `raft_api_port` | Raft 节点间内部通信端口。 |
| `raft_listen_host` | Raft 内部通信监听的本地 IP 地址。 |
| `raft_advertise_host` | 向其他 `databend-meta` 节点广播的主机名或 IP。 |
| `cluster_name` | Raft 节点间校验的逻辑集群名称。 |
| `wait_leader_timeout` | 等待选出 Leader 的超时时间（毫秒）。默认值：`180000`。 |
| **集群成员管理** | |
| `single` | 首次启动时是否以单节点模式引导 Raft 集群（`true` 或 `false`）。 |
| `join` | 新节点加入现有集群时填写的对端 `<raft_advertise_host>:<raft_api_port>` 地址列表。 |
| `leave_via` | 不启动服务，而是通过指定节点列表将 `leave_id` 对应节点移出集群后退出。 |
| `leave_id` | 配合 `leave_via` 使用，指定要移出集群的节点 ID。 |
| **RPC** | |
| `heartbeat_interval` | Leader 心跳间隔（毫秒）。默认值：`500`。 |
| `install_snapshot_timeout` | 安装快照的传输超时时间（毫秒）。默认值：`4000`。 |
| **Raft 日志存储** | |
| `log_cache_max_items` | 内存中缓存的最大 Raft 日志条数。默认值：`1000000`。 |
| `log_cache_capacity` | Raft 日志缓存的最大内存占用。默认值：`1 GiB`。 |
| `log_wal_chunk_max_records` | 单个 Raft WAL 分块文件的最大记录数。默认值：`100000`。 |
| `log_wal_chunk_max_size` | 单个 Raft WAL 分块文件的最大大小。默认值：`256 MiB`。 |
| **Raft 快照存储** | |
| `snapshot_chunk_size` | 流式传输快照时的分块大小。默认值：`4 MiB`。 |
| `snapshot_logs_since_last` | 触发构建新快照前允许累积的已提交日志条数。默认值：`1024`。 |
| `snapshot_db_block_keys` | 快照数据库每个数据块允许的最大键数。默认值：`8000`。 |
| `snapshot_db_block_cache_size` | 快照数据块缓存总内存预算。默认值：`1 GiB`。 |
| `max_applied_log_to_keep` | 快照生成后保留的已应用日志条数。默认值：`1000`。 |
