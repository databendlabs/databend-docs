---
title: TO_JSON
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.972-nightly"/>

Converts a VARIANT value to a string that contains the JSON representation of the value.

Unlike [TO_STRING](../../02-conversion-functions/to-string.md), `TO_JSON` keeps the double quotes of a JSON string and returns a JSON null as the string `null`, so the result is always valid JSON text that [PARSE_JSON](parse-json.md) can read back.

## Syntax

```sql
TO_JSON(<expr>)
```

## Arguments

| Arguments | Description                    |
|-----------|--------------------------------|
| `<expr>`  | An expression of type VARIANT. |

## Return Type

String. If the input is NULL, the function returns NULL.

## Usage Notes

- A JSON value converted with `TO_JSON` and parsed back with `PARSE_JSON` gives the same value. Whitespace and the order of object keys may differ from the original JSON text.
- Date, timestamp, interval, and binary values are written as JSON strings, so `PARSE_JSON` reads them back as strings.

## Examples

```sql
SELECT TO_JSON(PARSE_JSON('{"b":1,"a":[1,"x",null]}'));
╭─────────────────────────────────────────────────╮
│ to_json(parse_json('{"b":1,"a":[1,"x",null]}')) │
├─────────────────────────────────────────────────┤
│ {"a":[1,"x",null],"b":1}                        │
╰─────────────────────────────────────────────────╯
```

The following example compares `TO_JSON` with `TO_STRING` for a JSON string and a JSON null:

```sql
SELECT TO_JSON(PARSE_JSON('"abc"')), TO_STRING(PARSE_JSON('"abc"')),
       TO_JSON(PARSE_JSON('null')), TO_STRING(PARSE_JSON('null'));
╭─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│ to_json(parse_json('"abc"')) │ to_string(parse_json('"abc"')) │ to_json(parse_json('null')) │ to_string(parse_json('null')) │
├──────────────────────────────┼────────────────────────────────┼─────────────────────────────┼───────────────────────────────┤
│ "abc"                        │ abc                            │ null                        │ NULL                          │
╰─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

A date is written as a JSON string:

```sql
SELECT TO_JSON(TO_VARIANT('2024-01-02'::DATE));
╭─────────────────────────────────────────╮
│ to_json(to_variant('2024-01-02'::DATE)) │
├─────────────────────────────────────────┤
│ "2024-01-02"                            │
╰─────────────────────────────────────────╯
```
