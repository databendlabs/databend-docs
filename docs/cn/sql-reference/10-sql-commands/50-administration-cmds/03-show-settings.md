---
title: SHOW SETTINGS
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

显示当前会话中所有系统设置的生效值、内置默认值、取值范围及当前生效的[设置级别](#setting-levels)。

- 需要使用 SQL 对设置元数据进行过滤、排序或关联时，可查询 [`system.settings`](../../00-sql-reference/31-system-tables/system-settings.md)。
- 使用 [`SET`](02-set-global.md) 修改设置，或使用 [`UNSET`](02-unset.md) 取消覆盖。

## 语法

```sql
SHOW SETTINGS [ LIKE '<pattern>' | WHERE <expr> ] [ LIMIT <limit> ]
```

## 设置级别 {/* #setting-levels */}

Databend 严格按从高到低的优先级解析每一项设置：

**`Query（单次查询）` > `Session（会话级 SESSION）` > `Node Config（节点配置 LOCAL）` > `Global（租户全局 GLOBAL）` > `Default（内置默认 DEFAULT）`**

| 优先级 | `level` 列值 | 配置方式 | 生效范围 |
|--------|--------------|----------|----------|
| 1（最高） | `SESSION` | 查询 [`SETTINGS (...)`](../20-query-syntax/settings.md) 子句或 [`SET_VAR`](03-set-var.md) Hint | 仅当前单条 SQL 语句。 |
| 2 | `SESSION` | `SET <name> = <value>` | 仅当前客户端会话。 |
| 3 | `LOCAL` | `databend-query.toml` 中的 `[query.settings]` 或 `QUERY_SETTINGS_<NAME>` 环境变量 | 当前 `databend-query` 节点；优先级高于 `GLOBAL`（仅 `enterprise_license` 例外，由 `GLOBAL` 优先覆盖 `LOCAL`）。 |
| 4 | `GLOBAL` | `SET GLOBAL <name> = <value>` | 持久化在 Meta 服务中，对当前租户下所有集群生效。 |
| 5（最低） | `DEFAULT` | Databend 内置默认值 | 未设置任何覆盖时的默认回退值。 |

## 示例

```sql
SHOW SETTINGS LIKE 'max_%' LIMIT 4;

┌───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│            name             │ value │ default │          range          │  level  │                                     description                                     │  type  │
├─────────────────────────────┼───────┼─────────┼─────────────────────────┼─────────┼─────────────────────────────────────────────────────────────────────────────────────┼────────┤
│ max_execute_time_in_seconds │ 0     │ 0       │ [0, 1844674407370955... │ DEFAULT │ Sets the maximum query execution time in seconds. Setting it to 0 means no limit.   │ UInt64 │
│ max_result_rows             │ 0     │ 0       │ [0, 1844674407370955... │ DEFAULT │ Sets the maximum number of rows that can be returned in a query result.             │ UInt64 │
│ max_storage_io_requests     │ 64    │ 64      │ [4, 10000]              │ DEFAULT │ Sets the maximum number of concurrent storage I/O requests.                         │ UInt64 │
│ max_threads                 │ 8     │ 8       │ [1, 1024]               │ DEFAULT │ Sets the maximum number of threads to execute a request.                            │ UInt64 │
└───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
