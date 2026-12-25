---
title: ARRAY_REMOVE_FIRST
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.762"/>

Removes the first element from an array.

## Syntax

```sql
ARRAY_REMOVE_FIRST(<array>)
```

## Parameters

| Parameter | Description |
|-----------|-------------|
| `<array>` | The source array. |

## Return Type

Array with the first element removed.

## Notes

This function works with both standard arrays and Variant arrays.

## Examples

### Example 1: Standard Array

```sql
SELECT ARRAY_REMOVE_FIRST([1, 2, 3]);
```

Result:

```
[2, 3]
```

### Example 2: Variant Array

```sql
SELECT ARRAY_REMOVE_FIRST(PARSE_JSON('["apple", "banana", "orange"]'));
```

Result:

```
["banana", "orange"]
```

### Example 3: Single-Element Array

```sql
SELECT ARRAY_REMOVE_FIRST([1]);
```

Result:

```
[]
```
