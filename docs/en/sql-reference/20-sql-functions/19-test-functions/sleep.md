---
title: SLEEP
---

Sleeps asynchronously once per query for `seconds` seconds.

:::caution
Only used for testing where sleep is required.
:::

## Syntax

```sql
SLEEP(seconds)
```

## Arguments

| Arguments   | Description |
| ----------- | ----------- |
| seconds | Non-negative constant integer or floating-point number of seconds to sleep. |

## Return Type

UInt8

## Examples

```sql
SELECT sleep(2);
+----------+
| sleep(2) |
+----------+
|        0 |
+----------+
```
