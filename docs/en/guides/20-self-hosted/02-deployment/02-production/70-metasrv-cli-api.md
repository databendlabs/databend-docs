---
title: Databend Meta CLI
sidebar_label: Meta Service CLI
description: Access Databend Meta Service with databend-metactl
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.953"/>

Use `databend-metactl` to inspect and administer a running `databend-meta` cluster.

:::caution
Direct metadata mutations can break internal consistency. Prefer read-only queries unless following a documented recovery procedure.
:::

## Lua gRPC Client

`databend-metactl lua` runs Lua scripts against Meta Service over gRPC. `metactl.new_grpc_client(address[, opts])` accepts an optional configuration table (default RPC timeout: `60` seconds).

| Field | Meaning | Default |
| --- | --- | --- |
| `timeout` | RPC timeout, in seconds | `60` |
| `auto_sync_interval` | Client synchronization interval, in seconds | `1` |
| `username` | gRPC username | Inherited from CLI config |
| `password` | gRPC password | Inherited from CLI config |
| `max_msg_size` | Maximum gRPC message size, in bytes | Client library default |

- `timeout` and `auto_sync_interval` accept positive fractional seconds; zero or negative values are rejected.
- Unknown option fields return an error.
- Credentials can be overridden in the Lua table; TLS settings must be configured via CLI options.

Save a read-only script as `read-meta.lua`:

```lua
local client = metactl.new_grpc_client("127.0.0.1:9191", {
    timeout = 120,
    auto_sync_interval = 2
})
local value, err = client:get("example/key")
assert(err == nil, tostring(err))
print(metactl.to_string(value))
```

Run it with your configured client credentials and TLS settings:

```shell
databend-metactl lua --file read-meta.lua
```

:::note
Increasing `timeout` gives slow calls more time to complete, but a timed-out write can still commit on the server. Failed RPCs and calls taking 500 ms or longer are logged at `WARN` for troubleshooting.
:::
