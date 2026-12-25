---
title: VAR_SAMP
title_includes: VARIANCE
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.738"/>

Returns the sample variance of a set of numbers. NULL values are ignored.

## Syntax

```sql
VAR_SAMP(<expr>)
```

## Arguments

| Argument | Description              |
|----------|--------------------------|
| `<expr>` | Any numerical expression |

## Aliases

- [VARIANCE_SAMP](aggregate-variance-samp.md)
- `VARIANCE`

## Return Type

DOUBLE

## Example

```sql
SELECT VAR_SAMP(x) AS var_samp_x
FROM (VALUES (10), (20), (30), (40), (50)) AS t(x);
```

```
| var_samp_x |
|------------|
|      250.0 |
```
