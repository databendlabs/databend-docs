---
title: "Query API"
sidebar_label: "Query API"
description: "使用账户 API token 在 Databend Cloud 上执行 SQL：提交查询、读取结果分页、释放或取消查询。"
---

调用前请先阅读[概览](./index.md)，了解鉴权、请求约定和错误处理。

这些接口用于执行 SQL，已经支持 API token，使用 `X-DATABENDCLOUD-ORG` 和 `X-DATABENDCLOUD-WAREHOUSE` 请求头。请求和响应的详细说明见 [Query API 参考](https://raw.githubusercontent.com/databendcloud/databend-cloud-skill/main/references/query-api.md)。

| 方法 | 路径 | 用途 |
|---|---|---|
| `POST` | `/v1/query` | 执行 SQL。 |
| `GET` | `/v1/query/{queryId}` | 查询执行状态。 |
| `GET` | `/v1/query/{queryId}/page/{pageNum}` | 获取一页结果。 |
| `GET` | `/v1/query/{queryId}/final` | 释放结果。 |
| `POST` | `/v1/query/{queryId}/kill` | 取消查询。 |

一个计算集群可以包含多个 cluster，每个查询只在其中一个 cluster 上执行。Query API 的每个响应都带有 `X-DATABEND-ROUTE-HINT` 响应头，标识该 cluster。同一个查询的后续请求（查询状态、分页、final、kill）都要带上这个请求头，值取最近一次响应中的值。不带时，请求可能被路由到其他 cluster，并返回 `Query ID ... not found`。

```bash
# Start a query. The first request has no route hint.
curl -s -X POST "https://api.databend.cn/v1/query" \
  -H "X-DATABENDCLOUD-TOKEN: <api-token>" \
  -H "X-DATABENDCLOUD-ORG: <organization-id>" \
  -H "X-DATABENDCLOUD-WAREHOUSE: <warehouse-name>" \
  -H "Content-Type: application/json" \
  -d '{"sql":"SELECT 1"}'

# Fetch a later page with the route hint of the latest response.
curl -s "https://api.databend.cn/v1/query/<query-id>/page/1" \
  -H "X-DATABENDCLOUD-TOKEN: <api-token>" \
  -H "X-DATABENDCLOUD-ORG: <organization-id>" \
  -H "X-DATABENDCLOUD-WAREHOUSE: <warehouse-name>" \
  -H "X-DATABEND-ROUTE-HINT: <route-hint>"
```

响应中还可能有 `X-DATABEND-SESSION-ID`，它供 Cloud 控制台使用，脚本和 Agent 可以忽略。

:::note
如果 Shell 的引号处理导致请求中的 SQL 丢失分号或引号，可以改用标准输入发送 JSON。在 Bash 或 Zsh 中，将 `curl --data-binary @-` 与带引号的 here-document（`<<'EOF'`）配合使用。Shell 不会对其中的请求体做展开。

```bash
curl -s -X POST "https://api.databend.cn/v1/query" \
  -H "X-DATABENDCLOUD-TOKEN: <api-token>" \
  -H "X-DATABENDCLOUD-ORG: <organization-id>" \
  -H "X-DATABENDCLOUD-WAREHOUSE: <warehouse-name>" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'EOF'
{"sql":"SELECT 'fff';"}
EOF
```
:::

## 请求体 {/* #request-body */}

`POST /v1/query` 接受以下字段。其他字段（例如 `stage_attachment` 和 `string_fields`）服务端不会转发。响应格式见 [Databend HTTP API](/developer/apis/http)。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `sql` | string | 是 | 要执行的 SQL 语句。 |
| `session` | object | 否 | 查询运行时的会话状态，见下表。 |
| `pagination` | object | 否 | 结果分页设置，见下表。 |
| `params` | JSON | 否 | `sql` 中占位符的值，由 Databend 校验。服务端不会记录这些值。 |
| `query_id` | string | 否 | 自定义的查询 ID，最长 1,024 个字符。这样在收到第一个响应前就能知道查询 ID。 |

`session` 字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `database` | string | 当前数据库。默认：`default`。 |
| `role` | string | 执行查询的角色。默认：账户的默认角色。 |
| `settings` | object | 会话设置，值都是字符串，例如 `{"max_threads":"4"}`。 |

每个响应都带有一个 `session` 对象，表示查询执行后的状态，例如执行 `USE` 或 `SET` 之后的状态。要让下一个查询在同样的状态下执行，在下一个请求里原样传回这个对象。

`pagination` 字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `wait_time_secs` | integer | 每个请求等待下一页结果的秒数。小于 1 时按 1 处理，大于 30 时按 30 处理。 |
| `max_rows_per_page` | integer | 每页行数，至少为 1。每页还受约 4 MiB 的大小限制。 |
| `max_rows_in_buffer` | integer | 计算集群为客户端预先准备的行数。 |

请求示例：

```json
{
  "sql": "SELECT count(*) FROM orders",
  "session": { "database": "sales", "role": "analyst", "settings": { "max_threads": "4" } },
  "pagination": { "wait_time_secs": 10, "max_rows_per_page": 1000 }
}
```
