---
title: ARRAY_SORT
title_includes: ARRAY_SORT_ASC_NULL_FIRST, ARRAY_SORT_ASC_NULL_LAST, ARRAY_SORT_DESC_NULL_FIRST, ARRAY_SORT_DESC_NULL_LAST
---

对数组元素进行排序。默认情况下按升序排列并将 `NULL` 置于末尾。你可以传入可选的排序方向和 NULL 位置参数，或使用下列显式变体来控制顺序和 `NULL` 位置：

- `ARRAY_SORT_ASC_NULL_FIRST`
- `ARRAY_SORT_ASC_NULL_LAST`
- `ARRAY_SORT_DESC_NULL_FIRST`
- `ARRAY_SORT_DESC_NULL_LAST`

## 语法

```sql
ARRAY_SORT(<array> [, 'ASC' | 'DESC' [, 'NULLS FIRST' | 'NULLS LAST']])
ARRAY_SORT_ASC_NULL_FIRST(<array>)
ARRAY_SORT_ASC_NULL_LAST(<array>)
ARRAY_SORT_DESC_NULL_FIRST(<array>)
ARRAY_SORT_DESC_NULL_LAST(<array>)
```

:::note
在持久化表达式（如生成列、默认值或视图）中使用时，必须显式指定 NULL 排序位置——请为 `ARRAY_SORT` 传入全部三个参数，或使用显式的 `ARRAY_SORT_*` 变体。
:::

## 返回类型

`ARRAY`

## 示例

```sql
SELECT ARRAY_SORT([3, 1, 2]) AS sort_default;
```

```
+--------------+
| sort_default |
+--------------+
| [1,2,3]      |
+--------------+
```

```sql
SELECT ARRAY_SORT([NULL, 2, 1]) AS sort_with_nulls;
```

```
+----------------+
| sort_with_nulls|
+----------------+
| [1,2,NULL]     |
+----------------+
```

```sql
SELECT ARRAY_SORT([NULL, 2, 1], 'DESC', 'NULLS FIRST') AS desc_null_first_args;
```

```
+----------------------+
| desc_null_first_args |
+----------------------+
| [NULL,2,1]           |
+----------------------+
```

```sql
SELECT ARRAY_SORT_ASC_NULL_FIRST([NULL, 2, 1]) AS asc_null_first;
```

```
+----------------+
| asc_null_first |
+----------------+
| [NULL,1,2]     |
+----------------+
```

```sql
SELECT ARRAY_SORT_DESC_NULL_LAST([NULL, 2, 1]) AS desc_null_last;
```

```
+----------------+
| desc_null_last |
+----------------+
| [2,1,NULL]     |
+----------------+
```

```sql
SELECT ARRAY_SORT_DESC_NULL_FIRST([NULL, 2, 1]) AS desc_null_first;
```

```
+-----------------+
| desc_null_first |
+-----------------+
| [NULL,2,1]      |
+-----------------+
```
