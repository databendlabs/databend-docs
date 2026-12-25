---
title: ARRAY_TRANSFORM
title_includes: ARRAY_MAP, ARRAY_APPLY, JSON_ARRAY_TRANSFORM
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.762"/>

使用指定的 Lambda 表达式对数组中的每个元素进行转换。有关 Lambda 表达式的更多信息，请参阅 [Lambda 表达式](../../../30-stored-procedure-scripting/index.md#lambda-expressions)。

## 别名

- `ARRAY_MAP`
- `ARRAY_APPLY`
- `JSON_ARRAY_TRANSFORM`（用于 JSON 数组）

## 语法

```sql
ARRAY_TRANSFORM(<array>, <lambda_expression>)
```

## 返回类型

`ARRAY`（对于 JSON 数组则为 `VARIANT`）。

## 示例

在此示例中，数组中的每个数值元素都乘以 10，将原始数组转换为 `[10, 20, 30, 40]`：

```sql
SELECT ARRAY_TRANSFORM(
    [1, 2, 3, 4],
    data -> (data::Int * 10)
);

-[ RECORD 1 ]-----------------------------------
array_transform([1, 2, 3, 4], data -> data::Int32 * 10): [10,20,30,40]
```
