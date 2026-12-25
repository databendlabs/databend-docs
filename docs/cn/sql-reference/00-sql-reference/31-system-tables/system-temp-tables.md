---
title: system.temporary_tables
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.666"/>

提供集群范围内所有临时表的元数据与存储统计信息。可通过 `is_current_session` 列筛选属于当前会话的临时表。

| 列名                    | 类型      | 说明                                                    |
|-------------------------|-----------|---------------------------------------------------------|
| `database`              | String    | 临时表所属的数据库。                                    |
| `name`                  | String    | 临时表名称。                                            |
| `table_id`              | UInt64    | 临时表的唯一标识符。                                    |
| `engine`                | String    | 临时表使用的存储引擎（例如 `FUSE`）。                   |
| `user`                  | String    | 创建该临时表的用户。                                    |
| `session_id`            | String    | 临时表所属会话的 ID。                                   |
| `session_type`          | String    | 所属会话的协议或处理器类型（例如 `HTTPQuery`）。        |
| `is_current_session`    | Boolean   | 临时表是否属于当前会话（属于当前会话为 `true`，否则为 `false`）。 |
| `created_on`            | Timestamp | 临时表的创建时间。                                      |
| `updated_on`            | Timestamp | 临时表的最近更新时间。                                  |
| `compressed_data_bytes` | UInt64    | 压缩后的数据大小（单位：字节）。                        |
| `index_data_bytes`      | UInt64    | 索引数据大小（单位：字节）。                            |
| `num_rows`              | UInt64    | 临时表中的行数。                                        |
| `num_segments`          | UInt64    | 存储段（Segment）数量。                                 |
| `num_blocks`            | UInt64    | 存储块（Block）数量。                                   |
| `node`                  | String    | 托管该会话的集群节点。                                  |

```sql title='示例：'
SELECT * FROM system.temporary_tables;

*************************** 1. row ***************************
             database: default
                 name: my_table
             table_id: 4611686018427407904
               engine: FUSE
                 user: root
           session_id: e3c54c32-f3c0-4ea9-bdd2-65701aa3f2a6
         session_type: HTTPQuery
   is_current_session: true
           created_on: 2025-06-12 03:31:20.104512
           updated_on: 2025-06-12 03:31:25.412890
compressed_data_bytes: 1024
     index_data_bytes: 256
             num_rows: 100
         num_segments: 1
           num_blocks: 1
                 node: jxSgvulZFAq1sDckR1bu85
```