---
title: ARRAY_REMOVE_LAST
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.762"/>

Removes the last element from an array.

## Syntax

```sql
ARRAY_REMOVE_LAST(<array>)
```

## Parameters

| Parameter | Description |
|-----------|-------------|
| `<array>` | The source array. |

## Return Type

Array with the last element removed.

## Notes

This function works with both standard arrays and Variant arrays.

## Examples

### Example 1: Standard Array

```sql
SELECT ARRAY_REMOVE_LAST([1, 2, 3]);
```

Result:

```
[1, 2]
```

### Example 2: Variant Array

```sql
SELECT ARRAY_REMOVE_LAST(PARSE_JSON('["apple", "banana", "orange"]'));
```

Result:

```
["apple", "banana"]
```

### Example 3: Single-Element Array

```sql
SELECT ARRAY_REMOVE_LAST([1]);
```

Result:

```
[]
```
