---
title: Databend Meta CLI
sidebar_label: Meta Service 命令行工具
description: 使用 databend-metactl 访问与运维 Databend Meta Service 集群
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.953"/>

使用 `databend-metactl` 连接并管理运行中的 `databend-meta` 集群。

:::caution
直接修改底层元数据可能破坏内部一致性。除非按官方文档执行恢复操作，否则请优先使用只读查询。
:::

## Lua gRPC 客户端

`databend-metactl lua` 支持通过 Lua 脚本以 gRPC 访问 Meta Service。`metactl.new_grpc_client(address[, opts])` 可传入选项表（默认 RPC 超时为 `60` 秒）：

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| `timeout` | RPC 超时时间（秒） | `60` |
| `auto_sync_interval` | 客户端节点同步间隔（秒） | `1` |
| `username` | gRPC 用户名 | 继承命令行配置 |
| `password` | gRPC 密码 | 继承命令行配置 |
| `max_msg_size` | 单条 gRPC 消息最大字节数 | 客户端库默认值 |

- `timeout` 与 `auto_sync_interval` 支持正小数；传 `0`、负数或未知字段会报错。
- 认证凭据可在选项表中覆盖，TLS 必须通过命令行参数配置。

将以下只读示例保存为 `read-meta.lua`：

```lua
local client = metactl.new_grpc_client("127.0.0.1:9191", {
    timeout = 120,
    auto_sync_interval = 2
})
local value, err = client:get("example/key")
assert(err == nil, tostring(err))
print(metactl.to_string(value))
```

按现有凭据与 TLS 配置运行脚本：

```shell
databend-metactl lua --file read-meta.lua
```

:::note
调大 `timeout` 仅延长等待时间，写操作超时后仍可能在服务端提交成功。失败或耗时达到 500 毫秒的调用会以 `WARN` 级别记录日志，便于排查慢请求。
:::
