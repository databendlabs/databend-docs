---
title: TO_JSON
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.972-nightly"/>

将 VARIANT 值转换为字符串，字符串的内容是该值的 JSON 表示。

和 [TO_STRING](../../02-conversion-functions/to-string.md) 不同，`TO_JSON` 会保留 JSON 字符串的双引号，并把 JSON null 转换为字符串 `null`。因此它的结果总是合法的 JSON 文本，可以用 [PARSE_JSON](parse-json.md) 读回。

## 语法

```sql
TO_JSON(<expr>)
```

## 参数

| 参数     | 描述                       |
|----------|----------------------------|
| `<expr>` | 一个 VARIANT 类型的表达式。 |

## 返回类型

String。如果输入为 NULL，函数返回 NULL。

## 使用说明

- JSON 值经过 `TO_JSON` 转换后，再用 `PARSE_JSON` 解析，会得到相同的值。空白字符和对象中键的顺序可能和原来的 JSON 文本不同。
- 日期、时间戳、时间间隔和二进制值会被写成 JSON 字符串，所以 `PARSE_JSON` 读回的是字符串。

## 示例

```sql
SELECT TO_JSON(PARSE_JSON('{"b":1,"a":[1,"x",null]}'));
╭─────────────────────────────────────────────────╮
│ to_json(parse_json('{"b":1,"a":[1,"x",null]}')) │
├─────────────────────────────────────────────────┤
│ {"a":[1,"x",null],"b":1}                        │
╰─────────────────────────────────────────────────╯
```

下面的示例对比了 `TO_JSON` 和 `TO_STRING` 对 JSON 字符串和 JSON null 的处理：

```sql
SELECT TO_JSON(PARSE_JSON('"abc"')), TO_STRING(PARSE_JSON('"abc"')),
       TO_JSON(PARSE_JSON('null')), TO_STRING(PARSE_JSON('null'));
╭─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│ to_json(parse_json('"abc"')) │ to_string(parse_json('"abc"')) │ to_json(parse_json('null')) │ to_string(parse_json('null')) │
├──────────────────────────────┼────────────────────────────────┼─────────────────────────────┼───────────────────────────────┤
│ "abc"                        │ abc                            │ null                        │ NULL                          │
╰─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

日期会被写成 JSON 字符串：

```sql
SELECT TO_JSON(TO_VARIANT('2024-01-02'::DATE));
╭─────────────────────────────────────────╮
│ to_json(to_variant('2024-01-02'::DATE)) │
├─────────────────────────────────────────┤
│ "2024-01-02"                            │
╰─────────────────────────────────────────╯
```

