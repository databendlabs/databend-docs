---
title: VAR_POP
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.738"/>

返回一组数值的总体方差。计算时会忽略 NULL 值。

## 语法

```sql
VAR_POP(<expr>)
```

## 参数

| 参数     | 描述           |
|----------|----------------|
| `<expr>` | 任意数值表达式 |

## 别名

- [VARIANCE_POP](aggregate-variance-pop.md)

## 返回类型

DOUBLE

## 示例

```sql
SELECT VAR_POP(x) AS var_pop_x
FROM (VALUES (10), (20), (30), (40), (50)) AS t(x);
```

```
| var_pop_x |
|-----------|
|     200.0 |
```
