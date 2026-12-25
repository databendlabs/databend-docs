---
title: SHOW PROCESSLIST
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.190"/>

The Databend process list indicates the operations currently being performed by the set of threads executed within the server.

See also: [KILL](01-kill.md)

## Syntax

```sql
SHOW PROCESSLIST [LIKE '<pattern>' | WHERE <expr>] [LIMIT <limit>]
```

## Output Columns

| Column | Description |
|--------|-------------|
| `id` | Session ID. |
| `node` | Query node ID executing the session. |
| `type` | Client protocol type (for example, `MySQL`, `HTTP`, or `FlightSQL`). |
| `host` | Client host and port. |
| `user` | Authenticated user name. |
| `command` | Current session command (for example, `Query` or `Idle`). |
| `database` | Current database of the session. |
| `extra_info` | SQL statement currently executing. |
| `memory_usage` | Current memory usage in bytes. |
| `data_read_bytes` | Storage bytes read by the running query. |
| `data_write_bytes` | Storage bytes written by the running query. |
| `scan_progress_read_rows` | Rows scanned so far. |
| `scan_progress_read_bytes` | Uncompressed bytes scanned so far. |
| `mysql_connection_id` | MySQL protocol connection ID, if applicable. |
| `time` | Elapsed time in seconds. |
| `created_time` | Timestamp when the query or session started. |
| `status` | Current execution status (for example, `Running`). |
| `current_query_id` | Query ID of the currently executing statement. |
| `query_hash` | Hash of the query text. |
| `query_parameterized_hash` | Hash of the parameterized query text. |

## Examples

```sql
SHOW PROCESSLIST\G;
*************************** 1. row ***************************
                      id: c1152483-de11-4375-bfe3-a35ad2ae9311
                    node: xzi6pRbLUYasuA9QFB36m6
                    type: MySQL
                    host: 127.0.0.1:57636
                    user: root
                 command: Query
                database: default
              extra_info: select sum(number) from numbers(10000000000000)
            memory_usage: 0
         data_read_bytes: 0
        data_write_bytes: 0
 scan_progress_read_rows: 816930000
scan_progress_read_bytes: 6535440000
     mysql_connection_id: 9
                    time: 4
            created_time: 2025-05-20 02:48:49.749338
                  status: Running
        current_query_id: 09e41d9a-448f-4e43-8a6b-21c5c5048a2c
              query_hash: cd36a2072e7f9deaa746db7480200944
query_parameterized_hash: 9f2e184c7b0d5a31e86c4f21a09b7e12
*************************** 2. row ***************************
                      id: ed21393e-6b6b-4efe-b333-1643f531e8ac
                    node: xzi6pRbLUYasuA9QFB36m6
                    type: MySQL
                    host: 127.0.0.1:57637
                    user: root
                 command: Query
                database: system
              extra_info: show processlist
            memory_usage: 0
         data_read_bytes: 0
        data_write_bytes: 0
 scan_progress_read_rows: 0
scan_progress_read_bytes: 0
     mysql_connection_id: 10
                    time: 0
            created_time: 2025-05-20 02:48:53.102944
                  status: Running
        current_query_id: 4a7c38f1-9d20-41b2-9c83-77e01f5b2d19
              query_hash: 8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d
query_parameterized_hash: 8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d
```
