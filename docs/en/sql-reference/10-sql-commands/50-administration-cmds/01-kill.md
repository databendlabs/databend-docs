---
title: KILL
---

Forcibly terminates the currently running queries.

See also: [SHOW PROCESSLIST](07-show-processlist.md)

## Syntax

```sql
KILL QUERY|CONNECTION <session_id>
```

## Examples

```sql
SHOW PROCESSLIST\G;
*************************** 1. row ***************************
                      id: e04dd121-88f4-4290-85be-2b45c6e3b011
                    node: xzi6pRbLUYasuA9QFB36m6
                    type: MySQL
                    host: 127.0.0.1:65291
                    user: root
                 command: Query
                database: default
              extra_info: SELECT sum(number) from numbers_mt(10000000000) group by number%3, number%4, number%5
            memory_usage: 0
         data_read_bytes: 0
        data_write_bytes: 0
 scan_progress_read_rows: 2391200000
scan_progress_read_bytes: 19129600000
     mysql_connection_id: 9
                    time: 6
            created_time: 2025-05-20 02:48:49.749338
                  status: Running
        current_query_id: 09e41d9a-448f-4e43-8a6b-21c5c5048a2c
              query_hash: cd36a2072e7f9deaa746db7480200944
query_parameterized_hash: 9f2e184c7b0d5a31e86c4f21a09b7e12
*************************** 2. row ***************************
                      id: 179c99d5-1894-4d4c-a89e-4b293d404c88
                    node: xzi6pRbLUYasuA9QFB36m6
                    type: MySQL
                    host: 127.0.0.1:64597
                    user: root
                 command: Query
                database: default
              extra_info: show processlist
            memory_usage: 0
         data_read_bytes: 0
        data_write_bytes: 0
 scan_progress_read_rows: 0
scan_progress_read_bytes: 0
     mysql_connection_id: 10
                    time: 0
            created_time: 2025-05-20 02:48:55.120411
                  status: Running
        current_query_id: 4a7c38f1-9d20-41b2-9c83-77e01f5b2d19
              query_hash: 8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d
query_parameterized_hash: 8a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d

KILL QUERY 'e04dd121-88f4-4290-85be-2b45c6e3b011';
```