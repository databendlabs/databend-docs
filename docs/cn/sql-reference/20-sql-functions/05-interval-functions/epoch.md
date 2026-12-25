---
title: EPOCH
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.677"/>

从 `TIMESTAMP`（自 `1970-01-01 00:00:00 UTC` 起的秒数）或 `INTERVAL` 中提取总秒数，返回 `DOUBLE` 类型。

## 语法

```sql
EPOCH(<timestamp | interval>)
```

## 返回类型

`DOUBLE`

## 示例

```sql
SELECT EPOCH(TO_TIMESTAMP('1970-01-01 00:01:30')), EPOCH(TO_HOURS(1));

┌────────────────────────────────────────────┬───────────────────┐
│ epoch(to_timestamp('1970-01-01 00:01:30')) │ epoch(to_hours(1)) │
├────────────────────────────────────────────┼───────────────────┤
│                                         90 │              3600 │
└────────────────────────────────────────────┴───────────────────┘
```