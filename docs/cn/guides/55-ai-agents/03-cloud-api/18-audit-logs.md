---
title: 组织审计日志
sidebar_label: 审计日志
description: 组织管理员使用账户 API Token 查询审计日志和操作类型。
---

两个接口均为 Read，仅限当前组织的活跃 `account_admin`。组织由路径确定，不能用请求体切换。平台管理端 `/api/v1/admin/` 不对账户 Token 开放。

鉴权见[概览](./index.md)。请求头使用 `X-DATABENDCLOUD-TOKEN`，JSON 请求使用 `Content-Type: application/json`。如果还传了 `X-DATABENDCLOUD-ORG`，其值必须与请求中的 `orgSlug` 一致。

## 查询接口 {/* #endpoints */}

- `GET /api/v1/orgs/{orgSlug}/audit-logs/options/action`：无请求体。`data` 为包含 `index`、`value` 的对象数组。筛选时传 `value`，不要传序号。
- `POST /api/v1/orgs/{orgSlug}/audit-logs/query`：请求体可为 `{}`。`page`、`perPage` 为整数，默认 1、50。可选精确筛选字段：`accountID`（整数）、`accountEmail`、`ip`、`subject`、`action`（字符串）。`createdAtStart` 和 `createdAtEnd` 使用 UTC 日期 `YYYY-MM-DD`；开始日期从 00:00:00 算起，结束日期截至 23:59:59。

```json
{"page":1,"perPage":50,"subject":"warehouse","action":"create","createdAtStart":"2026-12-01","createdAtEnd":"2026-12-07"}
```

`data` 包含 `total`、`page`、`perPage`、`list`，按 ID 降序返回。每条记录包括 `id`、`orgId`、`orgName`、`orgAvatar`、`tenantId`、`accountId`、`accountName`、`accountAvatar`、`accountEmail`、`ip`、`subject`、`action`、`args`、`createdAt`。账户 Token 不返回原始操作参数，`args` 为字符串 `"{}"`。
