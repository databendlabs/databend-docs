---
title: system.user_functions
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

Contains information about user-defined functions and external functions in the system.

Remote UDF metadata hides server header values as `***`. It also masks URL usernames, passwords, query-parameter values, and fragments in the displayed address. This affects the displayed definition, not the stored connection credentials or function execution. The shared metadata formatter applies the same masking to `/v1/user_functions` output.

See also: [SHOW USER FUNCTIONS](/sql/sql-commands/administration-cmds/show-user-functions).

| Column         | Type      | Description                                                                   |
|----------------|-----------|-------------------------------------------------------------------------------|
| `name`         | String    | Name of the user-defined function.                                            |
| `is_aggregate` | Boolean   | `true` for aggregate functions; `false` for scalar functions.                 |
| `description`  | String    | Optional function description.                                                |
| `arguments`    | String    | JSON-formatted argument and return type metadata.                             |
| `language`     | String    | Implementation language (for example, `SQL` or `python`).                     |
| `definition`   | String    | Function body or external server definition (with sensitive values masked).   |
| `created_on`   | Timestamp | Timestamp when the function was created.                                      |
| `update_on`    | Timestamp | Timestamp when the function was last updated.                                 |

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