---
title: 告警订阅与审计日志
sidebar_label: 告警与审计
description: 使用账户 API Token 管理告警订阅、发送测试通知、查询投递历史和组织审计日志。
---

鉴权见[概览](./index.md)。请求头使用 `X-DATABENDCLOUD-TOKEN`，JSON 请求使用 `Content-Type: application/json`。如果还传了 `X-DATABENDCLOUD-ORG`，其值必须与请求中的 `orgSlug` 一致。

## 告警接口 {/* #alerts */}

组织活跃成员可调用以下 8 个 POST 接口。每个请求体都必须包含 `orgSlug`（字符串，组织标识）。路径中的 `{subscriptionId}` 是当前组织的订阅 ID（正 int32），不要在请求体重复传入。成功时返回 `success: true`，下表列出 `data` 内容。

| 路径 | 类型 | 除 orgSlug 外的请求体字段 | 成功结果 |
|---|---|---|---|
| `/api/v2/alerts/presets` | Read | 无 | `alerts` 可选名称数组、`template` 默认模板 |
| `/api/v2/alerts/subscriptions` | Read | `page`、`perPage` | 订阅分页 |
| `/api/v2/alerts/subscription/create` | Write | 完整订阅配置 | `id`、`name` |
| `/api/v2/alerts/subscription/{subscriptionId}/info` | Read | 无 | 单条订阅 |
| `/api/v2/alerts/subscription/{subscriptionId}/update` | Write | 完整订阅配置，替换旧配置 | `id`、`name` |
| `/api/v2/alerts/subscription/{subscriptionId}/delete` | Write | 无 | 仅 `success` |
| `/api/v2/alerts/subscription/test` | Write | 完整订阅配置，不传 ID | 仅 `success`，实际发送通知 |
| `/api/v2/alerts/delivery-histories` | Read | `page`、`perPage` | 投递历史分页 |

例如，先用 `{"orgSlug":"acme"}` 查询预设。创建后用返回的 `id`（如 `12`）替换路径参数，向 `/api/v2/alerts/subscription/12/info` 提交相同请求体查询详情。删除也只传 `orgSlug`。两种列表均可使用 `{"orgSlug":"acme","page":1,"perPage":20}`。`page` 和 `perPage` 为可选 int32，缺省或非正时分别按 1 和 20 查询，按 ID 降序排列；建议显式传入分页值，响应回显请求值。

### 创建、更新和测试 {/* #subscription */}

| 字段 | 类型 | 必填 | 规则 |
|---|---|---|---|
| `orgSlug` | string | 是 | 当前组织标识。 |
| `name` | string | 是 | 去掉首尾空白后非空，最长 256 字节。创建和更新时不能与同组织其他订阅重名。 |
| `alerts` | string[] | 是 | 去除空白、空项和重复项后至少一项。使用预设返回的名称；`["All"]` 匹配全部公开预设，不能与具体名称混用。 |
| `templateMode` | int32 | 否 | `1` 默认，`2` 自定义。创建和测试时省略取 1；更新时省略保留原模式。 |
| `template` | string | 条件 | 模式 1 可省略；模式 2 必须提供非空、可解析的 Go `text/template`。更新时即使沿用自定义模式也需重传模板。 |
| `channels` | object[] | 是 | 至少一个渠道，每种 `kind` 最多出现一次。更新时整体替换，包括所有接收目标。 |
| `channels[].kind` | string | 是 | `email` 或 `feishuBot`，区分大小写。 |
| `channels[].targets` | object[] | 是 | 每个渠道至少一个接收目标。 |
| `targets[].accountId` | uint64 | 邮件必填 | 使用[组织成员](./09-organization.md)的账号 ID，不填邮箱，不同时传 `datasourceId`。 |
| `targets[].datasourceId` | uint64 | 飞书必填 | 使用本组织已有的[飞书机器人数据源](./13-data-sources.md) ID，不填 Webhook 地址，不同时传 `accountId`。 |

64 位 ID 建议传十进制字符串。以下是双渠道自定义模板示例，替换组织和 ID 后可用于创建、更新或测试：

```json
{
  "orgSlug": "acme",
  "name": "ops-alerts",
  "alerts": ["TaskExecutionFailed", "WarehouseQueuedQueriesHigh"],
  "templateMode": 2,
  "template": "{{range .Alerts}}{{index .Labels \"alertname\"}}: {{.Status}} — {{index .Annotations \"summary\"}}{{end}}",
  "channels": [
    {"kind": "email", "targets": [{"accountId": "7"}, {"accountId": "8"}]},
    {"kind": "feishuBot", "targets": [{"datasourceId": "42"}]}
  ]
}
```

当前预设包括 `TooManyTaskErrors`（短期内任务错误过多）、`WarehouseQueuedQueriesHigh`（集群排队查询过多）、`TaskExecutionFailed`（定时任务执行失败）。以 `presets` 实时结果为准。模板使用 Alertmanager 上下文，包含 `.Alerts` 数组、`.GroupLabels`、`.CommonLabels`、`.CommonAnnotations`；数组元素可读取 `.Labels`、`.Annotations`、`.Status`、`.StartsAt`。模板按 Markdown 渲染，邮件转换为 HTML。

**测试会向实际目标发送通知**。使用第一个具体告警名称，`All` 使用首个公开预设。无需已有订阅，不保存订阅，不写投递历史。每个服务实例按 Token 单独限流，最多突发 3 次，每 10 秒恢复 1 次，超限返回 429。部分目标可能已经收到通知，失败时先核对再重试。

### 返回字段 {/* #responses */}

- 分页：`data.total`、`page`、`perPage`、`list`。创建或更新示例：`{"success":true,"data":{"id":12,"name":"ops-alerts"}}`。
- 订阅：`id`、`orgId`、`name`、`alerts`、`templateMode`、`template`、`channels`、`createdAccountId`、`createdAccountName`、`createdAccountEmail`、`updatedAccountId`、`updatedAccountName`、`updatedAccountEmail`、`createdAt`、`updatedAt`、`deletedAt`。更新人和时间字段可能为空或省略。目标中的 `accountName`、`accountEmail`、`datasourceName` 是显示信息，写入时只传 ID。
- 投递历史：`id`、`alert`、`subscriptionName`、`createdAt`、`payload`（通知正文）、`summary`（`total`、`success`、`fail` 计数）和 `results`。每条结果包含 `kind`、`targets`、`success`（布尔值）和 `error`。目标字段与上述渠道一致。时间戳使用 RFC 3339。通知正文可能包含业务信息，请限制访问。

## 组织审计日志 {/* #audit-logs */}

两个接口均为 Read，仅限当前组织的活跃 `account_admin`。组织由路径确定，不能用请求体切换。平台管理端 `/api/v1/admin/` 不对账户 Token 开放。

- `GET /api/v1/orgs/{orgSlug}/audit-logs/options/action`：无请求体。`data` 为包含 `index`、`value` 的对象数组。筛选时传 `value`，不要传序号。
- `POST /api/v1/orgs/{orgSlug}/audit-logs/query`：请求体可为 `{}`。`page`、`perPage` 为整数，默认 1、50。可选精确筛选字段：`accountID`（整数）、`accountEmail`、`ip`、`subject`、`action`（字符串）。`createdAtStart` 和 `createdAtEnd` 使用 UTC 日期 `YYYY-MM-DD`；开始日期从 00:00:00 算起，结束日期截至 23:59:59。

```json
{"page":1,"perPage":50,"subject":"warehouse","action":"create","createdAtStart":"2026-12-01","createdAtEnd":"2026-12-07"}
```

`data` 包含 `total`、`page`、`perPage`、`list`，按 ID 降序返回。每条记录包括 `id`、`orgId`、`orgName`、`orgAvatar`、`tenantId`、`accountId`、`accountName`、`accountAvatar`、`accountEmail`、`ip`、`subject`、`action`、`args`、`createdAt`。账户 Token 不返回原始操作参数，`args` 为字符串 `"{}"`。
