---
title: SHOW PROCESSLIST
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.190"/>

Databend 进程列表指示当前由服务器中执行的线程集执行的操作。

另请参阅：[KILL](01-kill.md)

## 语法

```sql
SHOW PROCESSLIST [LIKE '<pattern>' | WHERE <expr>] [LIMIT <limit>]
```

## 输出列

| 列名 | 描述 |
|------|------|
| `id` | 会话 ID。 |
| `node` | 执行该会话的查询节点 ID。 |
| `type` | 客户端协议类型（例如 `MySQL`、`HTTP` 或 `FlightSQL`）。 |
| `host` | 客户端主机地址和端口。 |
| `user` | 已认证的用户名。 |
| `command` | 当前会话命令（例如 `Query` 或 `Idle`）。 |
| `database` | 会话当前的数据库。 |
| `extra_info` | 当前正在执行的 SQL 语句。 |
| `memory_usage` | 当前内存占用（字节）。 |
| `data_read_bytes` | 当前查询已读取的存储字节数。 |
| `data_write_bytes` | 当前查询已写入的存储字节数。 |
| `scan_progress_read_rows` | 已扫描的行数。 |
| `scan_progress_read_bytes` | 已扫描的未压缩字节数。 |
| `mysql_connection_id` | MySQL 协议连接 ID（如适用）。 |
| `time` | 已运行时间（秒）。 |
| `created_time` | 查询或会话开始的时间戳。 |
| `status` | 当前执行状态（例如 `Running`）。 |
| `current_query_id` | 当前正在执行语句的查询 ID。 |
| `query_hash` | 查询文本的哈希值。 |
| `query_parameterized_hash` | 参数化查询文本的哈希值。 |

## 示例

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