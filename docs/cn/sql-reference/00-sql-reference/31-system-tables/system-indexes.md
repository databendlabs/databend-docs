---
title: system.indexes
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入版本：v1.1.50"/>

包含有关已创建索引（Index）的信息。

另请参阅：[SHOW INDEXES](../../10-sql-commands/50-administration-cmds/show-indexes.md)

```sql
CREATE TABLE t1 (id INT, content VARCHAR);

CREATE INVERTED INDEX idx_content ON default.t1(content);

SELECT * FROM system.indexes;

+-------------+----------+----------+-------+----------+-------------+----------------------------+----------------------------+
| name        | type     | database | table | original | definition  | created_on                 | updated_on                 |
+-------------+----------+----------+-------+----------+-------------+----------------------------+----------------------------+
| idx_content | INVERTED | default  | t1    |          | t1(content) | 2025-05-13 01:22:34.123456 | 2025-05-13 01:22:34.123456 |
+-------------+----------+----------+-------+----------+-------------+----------------------------+----------------------------+
```