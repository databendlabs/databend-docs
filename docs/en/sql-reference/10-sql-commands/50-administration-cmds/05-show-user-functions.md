---
title: SHOW USER FUNCTIONS
sidebar_position: 4
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.315"/>

Lists the existing user-defined functions and external functions in the system. Equivalent to `SELECT name, is_aggregate, description, arguments, language, created_on, update_on FROM system.user_functions ...`.

See also: [system.user_functions](../../00-sql-reference/31-system-tables/system-user-functions.md)

## Syntax

```sql
SHOW USER FUNCTIONS [LIKE '<pattern>' | WHERE <expr>] [LIMIT <limit>]
```

## Example

```sql
SHOW USER FUNCTIONS;

┌───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│      name      │ is_aggregate │ description │                         arguments                         │ language │         created_on         │          update_on         │
├────────────────┼──────────────┼─────────────┼───────────────────────────────────────────────────────────┼──────────┼────────────────────────────┼────────────────────────────┤
│ binary_reverse │ false        │             │ {"arg_types":["Binary NULL"],"return_type":"Binary NULL"} │ python   │ 2024-11-18 23:20:28.432842 │ 2024-11-18 23:20:28.432842 │
│ echo           │ false        │             │ {"arg_types":["String NULL"],"return_type":"String NULL"} │ python   │ 2024-11-18 23:21:46.838744 │ 2024-11-18 23:21:46.838744 │
│ isnotempty     │ false        │             │ {"parameters":["p"]}                                      │ SQL      │ 2024-11-18 23:22:10.125430 │ 2024-11-18 23:22:10.125430 │
└────────────────┴──────────────┴─────────────┴───────────────────────────────────────────────────────────┴──────────┴────────────────────────────┴────────────────────────────┘
```