---
title: VAR_SAMP
title_includes: VARIANCE
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.738"/>

返回一组数值的样本方差。计算时会忽略 NULL 值。

## 语法

```sql
VAR_SAMP(<expr>)
```

## 参数

| 参数     | 描述           |
|----------|----------------|
| `<expr>` | 任意数值表达式 |

## 别名

- [VARIANCE_SAMP](aggregate-variance-samp.md)
- `VARIANCE`

## 返回类型

DOUBLE

## 示例

```sql
SELECT VAR_SAMP(x) AS var_samp_x
FROM (VALUES (10), (20), (30), (40), (50)) AS t(x);
```

```
| var_samp_x |
|------------|
|      250.0 |
```
