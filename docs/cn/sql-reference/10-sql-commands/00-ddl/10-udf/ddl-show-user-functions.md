---
title: SHOW USER FUNCTIONS
sidebar_position: 4
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.558"/>

列出所有用户定义函数（User-Defined Function，UDF），包括标量函数（Scalar Function）、表函数（Table Function）、嵌入式函数（Embedded Function）和外部函数（External Function）。

## 语法

```sql
SHOW USER FUNCTIONS [ LIKE '<pattern>' | WHERE <expr> ] [ LIMIT <n> ]
```

## 输出列

| 列 | 描述 |
|--------|-------------|
| `name` | 函数名称 |
| `is_aggregate` | 是否为聚合函数（`true` 或 `false`） |
| `description` | 函数描述（如果提供） |
| `arguments` | 函数参数，以 JSON 格式表示 |
| `language` | 声明的语言（例如 `SQL`、`python`、`javascript` 或 `wasm`） |
| `created_on` | 函数创建时间戳 |
| `update_on` | 函数最近更新时间戳 |

## 示例

```sql
SHOW USER FUNCTIONS;

┌────────┬──────────────┬─────────────┬───────────────────────────────┬──────────┬────────────────────────────┬────────────────────────────┐
│  name  │ is_aggregate │ description │           arguments           │ language │         created_on         │          update_on         │
│ String │   Boolean    │   String    │            Variant            │  String  │         Timestamp          │         Timestamp          │
├────────┼──────────────┼─────────────┼───────────────────────────────┼──────────┼────────────────────────────┼────────────────────────────┤
│ get_v1 │ false        │             │ {"parameters":["input_json"]} │ SQL      │ 2024-11-18 23:20:28.432842 │ 2024-11-18 23:20:28.432842 │
│ gcd    │ false        │             │ {"parameters":["INT","INT"]}  │ python   │ 2024-11-18 23:21:46.838744 │ 2024-11-18 23:21:46.838744 │
└────────┴──────────────┴─────────────┴───────────────────────────────┴──────────┴────────────────────────────┴────────────────────────────┘
```