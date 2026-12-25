---
title: JSON 函数
---

本节提供 Databend 中 JSON 函数的参考信息。JSON 函数支持解析、验证、查询和操作 JSON 数据结构。

## JSON 解析与验证

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [PARSE_JSON](json/parse-json) | 将 JSON 字符串解析为 VARIANT 值 | `PARSE_JSON('{"name":"John","age":30}')` → `{"name":"John","age":30}` |
| [CHECK_JSON](json/check-json) | 验证字符串是否为有效 JSON（有效返回 `NULL`，无效返回错误字符串） | `CHECK_JSON('{"valid": true}')` → `NULL` |

## JSON 类型信息

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [JSON_TYPEOF](json/json-typeof) | 返回 JSON 值的类型 | `JSON_TYPEOF(PARSE_JSON('{"key": "value"}'))` → `'OBJECT'` |

## JSON 转换

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [JSON_TO_STRING](json/json-to-string) | 将 JSON 值转换为字符串 | `JSON_TO_STRING(PARSE_JSON('{"name":"John"}'))` → `'{"name":"John"}'` |
| [TO_JSON](json/to-json) | 将 JSON 值转换为 JSON 文本 | `TO_JSON(PARSE_JSON('"John"'))` → `'"John"'` |

## JSON 路径操作

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [JSON_PATH_EXISTS](json/json-path-exists) | 检查 JSON 路径是否存在 | `JSON_PATH_EXISTS(PARSE_JSON('{"a":1}'), '$.a')` → `true` |
| [JSON_PATH_MATCH](json/json-path-match) | 评估 JSONPath 谓词并返回布尔值 | `JSON_PATH_MATCH(PARSE_JSON('{"items":[1,2,3]}'), '$.items[*] > 2')` → `true` |
| [JSON_PATH_QUERY](json/json-path-query) | 使用 JSONPath 查询 JSON 数据 | `JSON_PATH_QUERY(PARSE_JSON('{"a":1,"b":2}'), '$.a')` → `1` |
| [JSON_PATH_QUERY_ARRAY](json/json-path-query-array) | 查询 JSON 数据并以数组形式返回结果 | `JSON_PATH_QUERY_ARRAY(PARSE_JSON('[1,2,3]'), '$[*]')` → `[1,2,3]` |
| [JSON_PATH_QUERY_FIRST](json/json-path-query-first) | 返回 JSON 路径查询的第一个结果 | `JSON_PATH_QUERY_FIRST(PARSE_JSON('[1,2,3]'), '$[*]')` → `1` |

## JSON 数据提取

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [GET](json/get) | 按索引或字段名从 JSON 提取值 | `GET(PARSE_JSON('{"name":"John"}'), 'name')` → `"John"` |
| [GET_IGNORE_CASE](json/get-ignore-case) | 以不区分大小写的方式按字段名提取值 | `GET_IGNORE_CASE(PARSE_JSON('{"Name":"John"}'), 'name')` → `"John"` |
| [GET_BY_KEYPATH](json/get-by-keypath) | 使用 `{segment}` 键路径提取嵌套值 | `GET_BY_KEYPATH(PARSE_JSON('{"user":{"name":"Ada"}}'), '{user,name}')` → `"Ada"` |
| [GET_PATH](json/get-path) | 使用路径表示法提取值 | `GET_PATH(PARSE_JSON('{"user":{"name":"John"}}'), 'user.name')` → `"John"` |
| [JSON_EXTRACT_PATH_TEXT](json/json-extract-path-text) | 使用路径从 JSON 提取文本值 | `JSON_EXTRACT_PATH_TEXT('{"name":"John"}', 'name')` → `'John'` |
| [JSON_EACH](json/json-each) | 将 JSON 对象展开为键值对 | `JSON_EACH(PARSE_JSON('{"a":1,"b":2}'))` → `[("a",1),("b",2)]` |
| [JSON_ARRAY_ELEMENTS](json/json-array-elements) | 将 JSON 数组展开为单个元素 | `JSON_ARRAY_ELEMENTS(PARSE_JSON('[1,2,3]'))` → `1, 2, 3` |
| [JQ](json/jq) | 使用 jq 风格查询处理 JSON | `JQ('.name', PARSE_JSON('{"name":"John"}'))` → `"John"` |

## JSON 格式化与处理

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [JSON_PRETTY](json/json-pretty) | 以适当缩进格式化 JSON | `JSON_PRETTY(PARSE_JSON('{"a":1}'))` → 格式化后的 JSON 字符串 |
| [STRIP_NULL_VALUE](json/strip-null-value) | 将 JSON 的 null 值转换为 SQL 的 NULL 值 | `STRIP_NULL_VALUE(parse_json('null'))` → `NULL` |
| [JSON_STRIP_NULLS](json/json-strip-nulls) | 从 JSON 对象中移除 null 值 | `JSON_STRIP_NULLS(PARSE_JSON('{"a":1,"b":null}'))` → `{"a":1}` |

## JSON 包含与键检测

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [JSON_CONTAINS_IN_LEFT](json/json-contains) | 判断左侧 JSON 是否包含右侧 JSON | `JSON_CONTAINS_IN_LEFT(PARSE_JSON('{"a":1,"b":2}'), PARSE_JSON('{"b":2}'))` → `true` |
| [JSON_EXISTS_KEY](json/json-exists-keys) | 检查单个键是否存在 | `JSON_EXISTS_KEY(PARSE_JSON('{"a":1}'), 'a')` → `true` |
| [JSON_EXISTS_ANY_KEYS](json/json-exists-keys) | 只要键列表中任意一个存在即返回 `true` | `JSON_EXISTS_ANY_KEYS(PARSE_JSON('{"a":1}'), ['x','a'])` → `true` |
| [JSON_EXISTS_ALL_KEYS](json/json-exists-keys) | 仅当所有键都存在时返回 `true` | `JSON_EXISTS_ALL_KEYS(PARSE_JSON('{"a":1,"b":2}'), ['a','b'])` → `true` |
