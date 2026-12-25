---
title: HTTP Query API
sidebar_label: HTTP Query API
---

Execute SQL statements directly over HTTPS/HTTP without installing a database driver—ideal for webhooks, serverless functions, lightweight scripts, and custom tooling.

## 1. Endpoints

| Method & Path | Purpose |
|---------------|---------|
| `POST /v1/query/` | Submit a SQL statement and return the first result page |
| `GET /v1/query/<query_id>/page/<page_no>` | Fetch subsequent result pages (`next_uri`) |
| `GET /v1/query/<query_id>` | Poll running query status and scan/write progress (`stats_uri`) |
| `GET /v1/query/<query_id>/kill` | Cancel a running query (`kill_uri`) |
| `GET /v1/query/<query_id>/final` | Close the query cursor manually if you stop pagination early (`final_uri`) |

## 2. Submit a Query

Authenticate with HTTP Basic Auth (`-u "<sql_user>:<password>"`). On **Databend Cloud**, pass the target warehouse in the `X-DATABEND-WAREHOUSE` header:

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

# Self-Hosted (default port 8000)
curl -u "root:" \
  --request POST 'http://127.0.0.1:8000/v1/query/' \
  --header 'Content-Type: application/json' \
  --data-raw '{"sql": "SELECT version()"}'
```

## 3. Paginate Results & Handle Errors

- Always inspect the JSON `error` field even when HTTP status is `200`.
- Follow `next_uri` with the same credentials and `X-DATABEND-WAREHOUSE` header until `next_uri` returns `null` and `state` is `"Succeeded"`, collecting `data` rows from each page. Draining `next_uri` to `null` invokes `final_uri` automatically; call `final_uri` manually only when stopping early.
- To preserve session state (`USE <db>`, `SET <var>`, or temporary tables) across requests, pass the returned `session` object into your next `POST /v1/query/` payload.

For the full request/response schema, see [HTTP Handler Reference](/developer/apis/http). For Databend Cloud control-plane APIs (warehouses, tasks, billing, and data integration), see [Cloud API](/guides/ai-agents/cloud-api).
