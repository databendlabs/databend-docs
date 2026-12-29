---
title: Meta Configurations
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

This page describes the Meta node configurations available in the [databend-meta.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-meta.toml) configuration file.

```toml title='databend-meta.toml'
# Usage:
# databend-meta -c databend-meta.toml

admin_api_address       = "0.0.0.0:28002"
grpc_api_address        = "0.0.0.0:9191"
# Set this to the IP or hostname reachable from databend-query nodes.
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

- Parameters omitted from `databend-meta.toml` use their built-in defaults; add them manually when you need custom values.
- Sample deployment topologies are available under [`scripts/ci/deploy/config`](https://github.com/databendlabs/databend/tree/main/scripts/ci/deploy/config) for reference.

## General Parameters

Place these top-level parameters before any `[section]` header in `databend-meta.toml`:

| Parameter                   | Description                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `admin_api_address`         | Listen IP address and port for the Admin HTTP API. Default: `"127.0.0.1:28002"`.                                 |
| `admin_tls_server_cert`     | Path to the PEM certificate file for serving the Admin HTTP API over HTTPS.                                      |
| `admin_tls_server_key`      | Path to the private key file for the Admin HTTP API TLS certificate.                                             |
| `grpc_api_address`          | Listen IP address and port for the Meta gRPC service. Default: `"127.0.0.1:9191"`.                               |
| `grpc_api_advertise_host`   | Hostname or IP published to `databend-query` clients when syncing Meta cluster endpoints.                        |
| `grpc_api_max_message_size` | Maximum MetaService gRPC message size in bytes. Default: `33554432` (`32 MiB`).                                  |
| `grpc_tls_server_cert`      | Path to the gRPC TLS server certificate file.                                                                    |
| `grpc_tls_server_key`       | Path to the gRPC TLS server key file.                                                                            |

:::tip
When `admin_tls_server_cert` and `admin_tls_server_key` are configured, connect `databend-metactl` over HTTPS by passing `--admin-tls-ca-cert <ca.pem>` and `--admin-tls-domain-name <server-name>`.
:::

## TLS Policy

These top-level settings apply to Meta gRPC, Raft, and Admin HTTPS connections when TLS is enabled. With no overrides, Meta keeps the same policy as before:

```toml
tls_key_exchange_groups = ["X25519MLKEM768", "X25519", "secp256r1", "secp384r1"]
tls_min_protocol_version = "1.2"
```

| Setting | Environment variable | Command-line flag |
|---------|----------------------|-------------------|
| `tls_key_exchange_groups` | `METASRV_TLS_KEY_EXCHANGE_GROUPS` | `--tls-key-exchange-groups` |
| `tls_min_protocol_version` | `METASRV_TLS_MIN_PROTOCOL_VERSION` | `--tls-min-protocol-version` |

Use a comma-separated list of groups in the environment variable or flag. Flags override environment variables, which override the config file. Use `databend-meta --cmd show-config` to check the effective values.

- The group order sets Meta's preference as a TLS client. As a TLS server, Meta accepts only the listed groups and uses the client's order.
- Set the minimum version to `"1.3"` to require TLS 1.3. A list with only ML-KEM groups requires this setting. For all supported groups and aliases, see [Query Node TLS Policy](./query-config.md#tls-policy).
- Invalid values prevent Meta from starting. Before restricting the policy, check that clients and Raft peers share a supported group and TLS version.

## [admin_auth] Section

Authenticates every Admin HTTP API endpoint except `/v1/health` using `Authorization: Bearer <token>`. Configure this section in `databend-meta.toml` only (tokens cannot be passed via CLI flags, preventing exposure in process listings).

```toml
[admin_auth]
strict = false

[[admin_auth.tokens]]
name  = "ops"
token = "<at least 32 visible ASCII characters>"
```

| Parameter | Description |
|-----------|-------------|
| `strict` | When `false`, logs unauthenticated requests during rollout without rejecting them. When `true`, rejects requests without a valid bearer token with `401 Unauthorized`. |
| `[[admin_auth.tokens]]` | List of accepted tokens. Each entry defines `name` (label recorded in logs and metrics instead of the secret) and `token` (at least `32` visible ASCII characters, such as `openssl rand -hex 32`; must not match any gRPC password or Raft secret). |

## [grpc_auth] Section

Configures username/password authentication for Meta gRPC client handshakes (`[meta]` `username` and `password` on Query nodes):

```toml
[grpc_auth]
strict = true

[[grpc_auth.credentials]]
username = "root"
password = "<strong-password>"
```

| Parameter | Description |
|-----------|-------------|
| `strict` | When `true`, rejects gRPC connections that omit or fail password authentication. |
| `[[grpc_auth.credentials]]` | Accepted `username` and `password` pairs. |

## [log] Section

### [log.file] Section

| Parameter | Description |
|-----------|-------------|
| `on` | Enables file logging. Default: `true`. |
| `level` | Log filter level. Built-in default: `"Warn,databend_=Info,openraft=Info"` (`"WARN"` in `databend-meta.toml`). |
| `dir` | Directory where log files are written. Default: `"./.databend/logs"`. |
| `format` | Log output format (`"text"` or `"json"`). Default: `"text"`. |
| `limit` | Maximum number of rotated log files retained. Default: `48`. |

### [log.stderr] Section

| Parameter | Description |
|-----------|-------------|
| `on` | Enables stderr logging. Default: `false`. |
| `level` | Log filter level. Default: `"Warn,databend_=Info,openraft=Info"`. |
| `format` | Log output format (`"text"` or `"json"`). Default: `"text"`. |

## [raft_config] Section

| Parameter | Description |
|-----------|-------------|
| `id` | Unique numeric node identifier in the Raft cluster. |
| `raft_dir` | Local directory storing Raft WAL and state machine snapshots. |
| `raft_api_port` | Port for internal Raft peer communication. |
| `raft_listen_host` | Local IP address for Raft peer traffic to listen on. |
| `raft_advertise_host` | Hostname or IP advertised to other `databend-meta` peers. |
| `cluster_name` | Logical cluster identifier verified across Raft peers. |
| `wait_leader_timeout` | Leader election wait timeout in milliseconds. Default: `180000`. |
| **Cluster Membership** | |
| `single` | Bootstraps a single-node Raft cluster on first startup (`true` or `false`). |
| `join` | Peer `<raft_advertise_host>:<raft_api_port>` addresses used when joining an existing cluster. |
| `leave_via` | Removes node `leave_id` from the cluster via the specified endpoints and exits without starting the server. |
| `leave_id` | Node ID to remove when running with `leave_via`. |
| **RPC** | |
| `heartbeat_interval` | Leader heartbeat interval in milliseconds. Default: `500`. |
| `install_snapshot_timeout` | Snapshot transfer timeout in milliseconds. Default: `4000`. |
| **Raft Log Storage** | |
| `log_cache_max_items` | Maximum Raft log entries cached in memory. Default: `1000000`. |
| `log_cache_capacity` | Maximum memory in bytes for the Raft log cache. Default: `1 GiB`. |
| `log_wal_chunk_max_records` | Maximum records per Raft WAL chunk file. Default: `100000`. |
| `log_wal_chunk_max_size` | Maximum size in bytes of a Raft WAL chunk file. Default: `256 MiB`. |
| **Raft Snapshot Storage** | |
| `snapshot_chunk_size` | Chunk size in bytes when streaming snapshots. Default: `4 MiB`. |
| `snapshot_logs_since_last` | Log entries committed before triggering a new Raft snapshot. Default: `1024`. |
| `snapshot_db_block_keys` | Maximum keys per block in the snapshot database. Default: `8000`. |
| `snapshot_db_block_cache_size` | Total memory budget for cached snapshot blocks. Default: `1 GiB`. |
| `max_applied_log_to_keep` | Applied log entries retained after a snapshot is built. Default: `1000`. |
