---
title: ARRAY_REMOVE_FIRST
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.762"/>

移除数组的第一个元素。

## 语法

```sql
ARRAY_REMOVE_FIRST(<array>)
```

## 参数

| 参数 | 说明 |
|-----------|-------------|
| `<array>` | 源数组。 |

## 返回类型

移除首个元素后的数组。

## 注意事项

此函数适用于标准数组和 Variant 数组。

## 示例

### 示例 1：标准数组

```sql
SELECT ARRAY_REMOVE_FIRST([1, 2, 3]);
```

结果：

```
[2, 3]
```

### 示例 2：Variant 数组

```sql
SELECT ARRAY_REMOVE_FIRST(PARSE_JSON('["apple", "banana", "orange"]'));
```

结果：

```
["banana", "orange"]
```

### 示例 3：单元素数组

```sql
SELECT ARRAY_REMOVE_FIRST([1]);
```

结果：

```
[]
```
