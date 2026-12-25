---
title: SHOW INDEXES
sidebar_position: 3
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.190"/>

显示已创建的索引。等效于 `SELECT * FROM system.indexes`。

另请参阅：[system.indexes](../../00-sql-reference/31-system-tables/system-indexes.md)

## 语法

```sql
SHOW INDEXES [LIKE '<pattern>' | WHERE <expr>] | [LIMIT <limit>]
```

## 示例

```sql
CREATE TABLE docs (id INT, content STRING);

CREATE INVERTED INDEX content_idx ON docs(content);

SHOW INDEXES;

┌─────────────┬──────────┬──────────┬───────┬────────────────────────────────────────────────────┬────────────┬────────────────────────────┬────────────┐
│    name     │   type   │ database │ table │                      original                      │ definition │         created_on         │ updated_on │
├─────────────┼──────────┼──────────┼───────┼────────────────────────────────────────────────────┼────────────┼────────────────────────────┼────────────┤
│ content_idx │ INVERTED │ default  │ docs  │ CREATE INVERTED INDEX content_idx ON docs(content) │ (content)  │ 2024-01-29 07:15:34.856234 │ NULL       │
└─────────────┴──────────┴──────────┴───────┴────────────────────────────────────────────────────┴────────────┴────────────────────────────┴────────────┘
```