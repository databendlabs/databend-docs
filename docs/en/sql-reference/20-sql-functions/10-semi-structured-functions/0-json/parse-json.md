---
title: PARSE_JSON
description:
  Interprets input JSON string, producing a VARIANT value
title_includes: TRY_PARSE_JSON
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.972-nightly"/>

`parse_json` and `try_parse_json` interprets an input string as a JSON document, producing a VARIANT value.

`try_parse_json` returns a NULL value if an error occurs during parsing.

## Syntax

```sql
PARSE_JSON(<expr> [, '<parameter>'])
TRY_PARSE_JSON(<expr> [, '<parameter>'])
```

## Arguments

| Arguments       | Description                                                                    |
|-----------------|--------------------------------------------------------------------------------|
| `<expr>`        | An expression of string type (e.g. VARCHAR) that holds valid JSON information. |
| `'<parameter>'` | Optional. A string constant that specifies how to handle duplicate keys in JSON objects. See the table below. |

| Parameter | Description |
|-----------|-------------|
| `s`       | Duplicate keys are not allowed, and an object with a duplicate key fails to parse. This is the default. |
| `d`       | Duplicate keys are allowed. The object keeps a single instance of the key, with the last value specified for it. This also applies to nested objects. |

## Usage Notes

- The parameter must be a constant and is case-sensitive. Any other value, including NULL, returns an error, also in `try_parse_json`.
- If `<expr>` is NULL, the function returns NULL.
- The parameter applies to string input. To parse a VARIANT value that holds JSON text with duplicate keys, convert it to a string first, for example `PARSE_JSON(TO_STRING(v), 'd')`.

:::note
The parsed value must fit the [VARIANT limits](../../../00-sql-reference/10-data-types/variant.md): each string, and each array or object nested inside another value, must be smaller than 256 MiB, and each array or object can hold at most 536,870,911 (2^29 - 1) elements. `PARSE_JSON` returns an error for a value beyond these limits, and `TRY_PARSE_JSON` returns NULL.
:::

## Return Type

VARIANT. `TRY_PARSE_JSON` returns a nullable VARIANT.

## Examples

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

### Handling Duplicate Keys

By default, a JSON object with a duplicate key fails to parse, and `try_parse_json` returns NULL:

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

With the `d` parameter, the last value of a duplicate key is kept:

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

An invalid parameter returns an error:

```sql
SELECT parse_json('{"a":1}', 'x');
error: APIError: QueryFailed: [1006]invalid parameter 'x' to function parse_json, expected 's' or 'd' while evaluating function `parse_json('{"a":1}', 'x')` in expr `parse_json('{"a":1}', 'x')` [v0.34.3]
```
