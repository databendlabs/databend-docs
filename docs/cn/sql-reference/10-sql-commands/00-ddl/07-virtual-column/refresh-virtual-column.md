---
title: REFRESH VIRTUAL COLUMN
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

<EEFeature featureName='VIRTUAL COLUMN'/>

新写入的 `VARIANT` 数据会自动生成虚拟列。对于早期存量历史数据，可使用 `REFRESH VIRTUAL COLUMN` 在线补建虚拟列，无需重写原表数据文件。

## 语法

```sql
REFRESH VIRTUAL COLUMN
{ ON | FOR } [ <catalog>. ][ <database>. ]<table_name>
[ LIMIT <n> ]
[ OVERWRITE ]
```

## 参数与返回值

| 项 | 说明 |
|----|------|
| `LIMIT <n>` | 可选，限制单次运行最多处理的数据块数量，便于在大表上分批执行；省略时处理全部剩余数据。 |
| `OVERWRITE` | 对已有虚拟列的数据块强制重新构建。 |
| **返回值（`refreshed_blocks`）** | 本次完成刷新的数据块数。已处理的数据会自动跳过；全部补建完毕后返回 `0`。 |

## 权限要求

| 权限 | 对象类型 | 说明 |
|------|----------|------|
| `SUPER` | Table | 刷新目标表上的虚拟列。 |

## 示例

```sql
CREATE TABLE events (id INT, payload VARIANT);

INSERT INTO events VALUES
  (1, '{"id": 1, "service": "databend"}'),
  (2, '{"id": 2, "service": "search"}');

-- 补建虚拟列（大表可配合 LIMIT <n> 分批执行，直至返回 0）
REFRESH VIRTUAL COLUMN ON events LIMIT 1000;

SHOW VIRTUAL COLUMNS WHERE table = 'events' AND database = 'default';
```
