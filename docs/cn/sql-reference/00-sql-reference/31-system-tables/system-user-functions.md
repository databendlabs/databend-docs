---
title: system.user_functions
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

包含系统中用户定义函数和外部函数的信息。

远程 UDF 元数据中的服务端请求头值会显示为 `***`。显示的地址中，URL 用户名、密码、查询参数值和片段也会被脱敏。这只影响显示的定义，不会修改已存储的连接凭证或函数执行行为。共用的元数据格式化逻辑会对 `/v1/user_functions` 输出应用相同的脱敏规则。

另请参阅：[SHOW USER FUNCTIONS](/sql/sql-commands/administration-cmds/show-user-functions)。

| 列名           | 类型      | 说明                                                |
|----------------|-----------|-----------------------------------------------------|
| `name`         | String    | 用户定义函数名称。                                  |
| `is_aggregate` | Boolean   | 是否为聚合函数（聚合函数为 `true`，标量函数为 `false`）。 |
| `description`  | String    | 可选的函数描述。                                    |
| `arguments`    | String    | JSON 格式的参数与返回类型元数据。                   |
| `language`     | String    | 实现语言（例如 `SQL` 或 `python`）。                |
| `definition`   | String    | 函数体或外部服务定义（敏感字段已脱敏）。            |
| `created_on`   | Timestamp | 函数的创建时间。                                    |
| `update_on`    | Timestamp | 函数的最近更新时间。                                |

```sql
SELECT * FROM system.user_functions;

┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│      name      │ is_aggregate │ description │                         arguments                         │ language │                                                 definition                                                │         created_on         │          update_on         │
├────────────────┼──────────────┼─────────────┼───────────────────────────────────────────────────────────┼──────────┼───────────────────────────────────────────────────────────────────────────────────────────────────────────┼────────────────────────────┼────────────────────────────┤
│ binary_reverse │ false        │             │ {"arg_types":["Binary NULL"],"return_type":"Binary NULL"} │ python   │  (Binary NULL) RETURNS Binary NULL LANGUAGE python HANDLER = binary_reverse ADDRESS = http://0.0.0.0:8815 │ 2025-06-12 03:30:10.123456 │ 2025-06-12 03:30:10.123456 │
│ echo           │ false        │             │ {"arg_types":["String NULL"],"return_type":"String NULL"} │ python   │  (String NULL) RETURNS String NULL LANGUAGE python HANDLER = echo ADDRESS = http://0.0.0.0:8815           │ 2025-06-12 03:30:22.234567 │ 2025-06-12 03:30:22.234567 │
│ isnotempty     │ false        │             │ {"parameters":["p"]}                                      │ SQL      │  (p) -> (NOT is_null(p))                                                                                  │ 2025-06-12 03:31:05.345678 │ 2025-06-12 03:31:05.345678 │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```