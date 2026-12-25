---
title: VAR_POP
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.738"/>

Returns the population variance of a set of numbers. NULL values are ignored.

## Syntax

```sql
VAR_POP(<expr>)
```

## Arguments

| Argument | Description              |
|----------|--------------------------|
| `<expr>` | Any numerical expression |

## Aliases

- [VARIANCE_POP](aggregate-variance-pop.md)

## Return Type

DOUBLE

## Example

```sql
SELECT VAR_POP(x) AS var_pop_x
FROM (VALUES (10), (20), (30), (40), (50)) AS t(x);
```

```
| var_pop_x |
|-----------|
|     200.0 |
```
