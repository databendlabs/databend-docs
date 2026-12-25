---
title: FACTORIAL
---

Returns the factorial (`x!`) of a non-negative integer `x`. `FACTORIAL(0)` returns `1`. Negative values and values greater than `20` return an error.

## Syntax

```sql
FACTORIAL( <x> )
```

## Examples

```sql
SELECT FACTORIAL(5);

┌──────────────┐
│ factorial(5) │
├──────────────┤
│          120 │
└──────────────┘
```