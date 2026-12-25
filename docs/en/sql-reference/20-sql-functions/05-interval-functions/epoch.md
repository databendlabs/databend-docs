---
title: EPOCH
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.677"/>

Extracts the total number of seconds from a `TIMESTAMP` (seconds since `1970-01-01 00:00:00 UTC`) or an `INTERVAL` as a `DOUBLE`.

## Syntax

```sql
EPOCH(<timestamp | interval>)
```

## Return Type

`DOUBLE`

## Examples

```sql
SELECT EPOCH(TO_TIMESTAMP('1970-01-01 00:01:30')), EPOCH(TO_HOURS(1));

┌────────────────────────────────────────────┬───────────────────┐
│ epoch(to_timestamp('1970-01-01 00:01:30')) │ epoch(to_hours(1)) │
├────────────────────────────────────────────┼───────────────────┤
│                                         90 │              3600 │
└────────────────────────────────────────────┴───────────────────┘
```