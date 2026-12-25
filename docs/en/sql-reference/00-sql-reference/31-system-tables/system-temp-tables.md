---
title: system.temporary_tables
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.666"/>

Provides metadata and storage statistics for temporary tables across the cluster. Use the `is_current_session` column to filter temporary tables belonging to the current session.

| Column                  | Type      | Description                                                                   |
|-------------------------|-----------|-------------------------------------------------------------------------------|
| `database`              | String    | Database that owns the temporary table.                                       |
| `name`                  | String    | Name of the temporary table.                                                  |
| `table_id`              | UInt64    | Unique identifier of the temporary table.                                     |
| `engine`                | String    | Storage engine of the temporary table (for example, `FUSE`).                  |
| `user`                  | String    | User who created the temporary table.                                         |
| `session_id`            | String    | Identifier of the session that owns the temporary table.                      |
| `session_type`          | String    | Protocol or handler type of the owning session (for example, `HTTPQuery`).    |
| `is_current_session`    | Boolean   | `true` if the temporary table belongs to the current session; `false` otherwise. |
| `created_on`            | Timestamp | Timestamp when the temporary table was created.                               |
| `updated_on`            | Timestamp | Timestamp when the temporary table was last updated.                          |
| `compressed_data_bytes` | UInt64    | Compressed data size, in bytes.                                               |
| `index_data_bytes`      | UInt64    | Index data size, in bytes.                                                    |
| `num_rows`              | UInt64    | Number of rows in the temporary table.                                        |
| `num_segments`          | UInt64    | Number of storage segments.                                                   |
| `num_blocks`            | UInt64    | Number of storage blocks.                                                     |
| `node`                  | String    | Cluster node hosting the owning session.                                      |

```sql title='Examples:'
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