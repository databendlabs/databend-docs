---
title: DESC SEQUENCE
sidebar_position: 4
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.742"/>

描述序列的属性。

## 语法

```sql
DESC SEQUENCE <sequence_name>
```

| 参数          | 描述                                                                                                             |
|---------------|------------------------------------------------------------------------------------------------------------------|
| sequence_name | 要描述的序列名称。该命令会显示序列的全部属性，包括起始值、步长、当前值、创建时间戳、最后更新时间戳以及注释信息。 |

## 示例

```sql
-- 创建序列
CREATE SEQUENCE seq;

-- 在 INSERT 语句中使用序列
CREATE TABLE tmp(a int, b uint64, c int);
INSERT INTO tmp select 10,nextval(seq),20 from numbers(3);

-- 查看序列属性
DESC SEQUENCE seq;

╭───────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│  name  │  start │ interval │ current │         created_on         │         updated_on         │      comment     │
├────────┼────────┼──────────┼─────────┼────────────────────────────┼────────────────────────────┼──────────────────┤
│ seq    │      1 │        1 │       4 │ 2025-05-20 02:48:49.749338 │ 2025-05-20 02:49:14.302917 │ NULL             │
╰───────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```
