---
title: 上下文函数
---

本页面提供 Databend 中上下文相关函数的参考信息。这些函数返回有关当前会话、数据库或系统上下文的信息。

:::note
上下文函数不能用于持久化表达式（例如生成列、列默认值或聚簇键）。
:::

## 会话信息函数

| 函数 | 描述 | 示例 |
|------|------|------|
| [CONNECTION_ID](connection-id.md) | 返回当前连接的连接 ID（UUID） | `CONNECTION_ID()` → `'23cb06ec-583e-4eba-b790-7c8cf72a53f8'` |
| `CLIENT_SESSION_ID` | 返回当前会话的客户端会话 ID | `CLIENT_SESSION_ID()` |
| [CURRENT_USER](current-user.md) | 返回当前连接的用户名和主机 | `CURRENT_USER()` → `'root'@'%'` |
| [CURRENT_TENANT_ID](current-tenant-id.md) | 返回当前已认证的租户 ID | `CURRENT_TENANT_ID()` → `'provider_acct'` |
| `CURRENT_ROLE` | 返回当前会话激活的主角色 | `CURRENT_ROLE()` → `'account_admin'` |
| `CURRENT_SECONDARY_ROLES` | 返回当前会话激活的次要角色 | `CURRENT_SECONDARY_ROLES()` |
| `CURRENT_AVAILABLE_ROLES` | 返回当前用户可用的角色列表 | `CURRENT_AVAILABLE_ROLES()` |
| `IS_ROLE_IN_SESSION` | 如果指定角色在当前会话中处于激活状态，则返回 `true` | `IS_ROLE_IN_SESSION('admin')` → `true` |
| [TIMEZONE](../05-datetime-functions/timezone.md) | 返回当前会话时区 | `TIMEZONE()` → `'UTC'` |
| `GETVARIABLE` | 返回会话变量的值 | `GETVARIABLE('my_var')` |
| [LAST_QUERY_ID](last-query-id.md) | 返回最后执行查询的查询 ID | `LAST_QUERY_ID()` → `'01890a5d-ac96-7cc6-8128-01d71ab8b93e'` |

## 数据库上下文函数

| 函数 | 描述 | 示例 |
|------|------|------|
| [CURRENT_CATALOG](current-catalog.md) | 返回当前目录的名称 | `CURRENT_CATALOG()` → `'default'` |
| [DATABASE](database.md) | 返回当前数据库的名称 | `DATABASE()` → `'default'` |
| `CURRENT_SCHEMA` | 返回当前数据库的名称（`DATABASE` 的别名） | `CURRENT_SCHEMA()` → `'default'` |

## 系统信息函数

| 函数 | 描述 | 示例 |
|------|------|------|
| [VERSION](version.md) | 返回 Databend 的完整版本字符串 | `VERSION()` → `'DatabendQuery v1.2.252-nightly-193ed56304'` |
| `CURRENT_VERSION` | 返回当前 Databend 版本 | `CURRENT_VERSION()` |
