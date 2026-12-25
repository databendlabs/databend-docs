---
title: SHOW USER FUNCTIONS
sidebar_position: 4
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.558"/>

Lists all user-defined functions including scalar functions, table functions, embedded functions, and external functions.

## Syntax

```sql
SHOW USER FUNCTIONS [ LIKE '<pattern>' | WHERE <expr> ] [ LIMIT <n> ]
```

## Output Columns

| Column | Description |
|--------|-------------|
| `name` | Function name |
| `is_aggregate` | Whether the function is an aggregate function (`true` or `false`) |
| `description` | Function description if provided |
| `arguments` | Function parameters in JSON format |
| `language` | Declared language (such as `SQL`, `python`, `javascript`, or `wasm`) |
| `created_on` | Function creation timestamp |
| `update_on` | Function last update timestamp |

## Examples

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