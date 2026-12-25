---
title: FACTORIAL
---

返回非负整数 `x` 的阶乘（`x!`）。`FACTORIAL(0)` 返回 `1`。负数或大于 `20` 的输入会返回错误。

## 语法

```sql
FACTORIAL( <x> )
```

## 示例

```sql
SELECT FACTORIAL(5);

┌──────────────┐
│ factorial(5) │
├──────────────┤
│          120 │
└──────────────┘
```