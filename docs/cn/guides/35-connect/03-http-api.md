---
title: HTTP 查询接口
sidebar_label: HTTP 查询接口
---

无需安装任何驱动，直接通过标准 HTTPS/HTTP 调用执行 SQL 查询——适用于 Serverless 云函数、Webhook、轻量级自动化脚本与自研工具。

## 1. 核心端点

| 方法与路径 | 用途 |
|------------|------|
| `POST /v1/query/` | 提交 SQL 语句并返回第一页结果 |
| `GET /v1/query/<query_id>/page/<page_no>` | 拉取后续分页结果（对应响应中的 `next_uri`） |
| `GET /v1/query/<query_id>` | 查询执行状态与扫描/写入进度（`stats_uri`） |
| `GET /v1/query/<query_id>/kill` | 终止正在执行的查询（`kill_uri`） |
| `GET /v1/query/<query_id>/final` | 提前终止分页时手动关闭服务端游标（`final_uri`） |

## 2. 发起 SQL 查询

使用 HTTP Basic Auth（`-u "<SQL用户名>:<密码>"`）认证；连接 **Databend Cloud** 时需通过请求头 `X-DATABEND-WAREHOUSE` 指定目标计算集群：

```bash
# Databend Cloud
curl -u "cloudapp:<password>" \
  --request POST 'https://<tenant>.gw.<region>.default.databend.com/v1/query/' \
  --header 'Content-Type: application/json' \
  --header 'X-DATABEND-WAREHOUSE: <warehouse>' \
  --data-raw '{
    "sql": "SELECT number, number * 2 AS doubled FROM numbers(3)",
    "session": {
      "database": "default",
      "settings": { "timezone": "UTC" }
    },
    "pagination": { "wait_time_secs": 5 }
  }'

# 私有化部署（默认端口 8000）
curl -u "root:" \
  --request POST 'http://127.0.0.1:8000/v1/query/' \
  --header 'Content-Type: application/json' \
  --data-raw '{"sql": "SELECT version()"}'
```

## 3. 分页拉取与错误处理

- 即使 HTTP 状态码为 `200`，也请始终检查响应 JSON 中的 `error` 字段是否为空。
- 循环请求返回的 `next_uri`（携带相同的认证信息与 `X-DATABEND-WAREHOUSE` 请求头），累加每一页的 `data` 数组，直至 `next_uri` 返回 `null` 且 `state` 为 `"Succeeded"`。沿 `next_uri` 拉取至 `null` 时会自动触发 `final_uri`；仅需在提前终止分页时手动调用 `final_uri`。
- 如需跨请求保持会话上下文（`USE <db>`、`SET` 变量或临时表），将上一次响应返回的 `session` 对象原样传入下一次请求的 `session` 字段即可。

完整请求/响应字段规范请参阅 [HTTP 接口参考](/developer/apis/http)；如需调用计算集群启停、同步任务与账单等管控接口，请参阅 [Cloud API](/guides/ai-agents/cloud-api)。
