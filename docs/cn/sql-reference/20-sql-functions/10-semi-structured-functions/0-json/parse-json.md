---
title: PARSE_JSON
description: 解析输入的 JSON 字符串，生成一个 VARIANT 值。
title_includes: TRY_PARSE_JSON
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.972-nightly"/>

`parse_json` 和 `try_parse_json` 将输入的字符串解析为 JSON 文档，并生成一个 VARIANT 值。

如果解析过程中发生错误，`try_parse_json` 会返回 NULL 值。

## 语法

```sql
PARSE_JSON(<expr> [, '<parameter>'])
TRY_PARSE_JSON(<expr> [, '<parameter>'])
```

## 参数

| 参数            | 描述                                                                 |
|-----------------|----------------------------------------------------------------------|
| `<expr>`        | 一个字符串类型的表达式（例如 VARCHAR），其中包含有效的 JSON 信息。 |
| `'<parameter>'` | 可选。一个字符串常量，指定如何处理 JSON 对象中重复的键，取值见下表。 |

| 参数取值 | 描述 |
|----------|------|
| `s`      | 不允许重复的键，对象中有重复的键时解析失败。这是默认行为。 |
| `d`      | 允许重复的键。对象中只保留该键的一个实例，值为最后一次出现的值。嵌套的对象也是如此。 |

## 使用说明

- 参数必须是常量，并且区分大小写。其他取值（包括 NULL）都会报错，`try_parse_json` 也会报错。
- 如果 `<expr>` 为 NULL，函数返回 NULL。
- 参数只作用于字符串类型的输入。如果 VARIANT 值中存储的是一段带有重复键的 JSON 文本，可以先把它转成字符串再解析，例如 `PARSE_JSON(TO_STRING(v), 'd')`。

:::note
解析出的值必须符合 [VARIANT 的限制](../../../00-sql-reference/10-data-types/variant.md)：每个字符串，以及嵌套在其他值中的每个数组或对象，都必须小于 256 MiB；每个数组或对象最多包含 536,870,911（2^29 - 1）个元素。超出限制时，`PARSE_JSON` 会报错，`TRY_PARSE_JSON` 返回 NULL。
:::

## 返回类型

VARIANT。`TRY_PARSE_JSON` 返回 nullable VARIANT。

## 示例

```sql
SELECT parse_json('[-1, 12, 289, 2188, false]');
╭──────────────────────────────────────────╮
│ parse_json('[-1, 12, 289, 2188, false]') │
├──────────────────────────────────────────┤
│ [-1,12,289,2188,false]                   │
╰──────────────────────────────────────────╯

SELECT try_parse_json('{ "x" : "abc", "y" : false, "z": 10} ');
╭─────────────────────────────────────────────────────────╮
│ try_parse_json('{ "x" : "abc", "y" : false, "z": 10} ') │
├─────────────────────────────────────────────────────────┤
│ {"x":"abc","y":false,"z":10}                            │
╰─────────────────────────────────────────────────────────╯
```

### 处理重复的键

默认情况下，JSON 对象中有重复的键时解析失败，`try_parse_json` 返回 NULL：

```sql
SELECT parse_json('{"a":1,"b":2,"a":3}');
error: APIError: QueryFailed: [1006]duplicate object attribute "a", pos 16 while evaluating function `parse_json('{"a":1,"b":2,"a":3}')` in expr `CAST('{"a":1,"b":2,"a":3}' AS Variant)` [v0.34.3]

SELECT try_parse_json('{"a":1,"b":2,"a":3}');
╭───────────────────────────────────────╮
│ try_parse_json('{"a":1,"b":2,"a":3}') │
├───────────────────────────────────────┤
│ NULL                                  │
╰───────────────────────────────────────╯
```

使用参数 `d` 时，重复的键保留最后一次出现的值：

```sql
SELECT parse_json('{"a":1,"b":2,"a":3}', 'd');
╭────────────────────────────────────────╮
│ parse_json('{"a":1,"b":2,"a":3}', 'd') │
├────────────────────────────────────────┤
│ {"a":3,"b":2}                          │
╰────────────────────────────────────────╯

SELECT try_parse_json('{"a":{"x":1,"x":2}}', 'd');
╭────────────────────────────────────────────╮
│ try_parse_json('{"a":{"x":1,"x":2}}', 'd') │
├────────────────────────────────────────────┤
│ {"a":{"x":2}}                              │
╰────────────────────────────────────────────╯
```

参数取值无效时会报错：

```sql
SELECT parse_json('{"a":1}', 'x');
error: APIError: QueryFailed: [1006]invalid parameter 'x' to function parse_json, expected 's' or 'd' while evaluating function `parse_json('{"a":1}', 'x')` in expr `parse_json('{"a":1}', 'x')` [v0.34.3]
```
