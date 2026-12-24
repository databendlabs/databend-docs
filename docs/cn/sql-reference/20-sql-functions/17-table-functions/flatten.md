---
title: FLATTEN
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.213"/>

将嵌套的 JSON 或数组数据转换为表格格式，其中每个元素或字段表示为单独的行。

## 语法

```sql
[LATERAL] FLATTEN (
  INPUT => <expr>
  [, PATH => <expr>]
  [, OUTER => TRUE | FALSE]
  [, RECURSIVE => TRUE | FALSE]
  [, MODE => 'OBJECT' | 'ARRAY' | 'BOTH']
)
```

## 参数

| 参数 | 说明 | 默认值 |
|-----------|-------------|---------|
| `INPUT` | 要展平的 JSON 或数组数据 | 必需 |
| `PATH` | 要展平的数组/对象的路径 | 无 |
| `OUTER` | 包含结果为零的行（即值为 NULL 的行） | `FALSE` |
| `RECURSIVE` | 递归展平嵌套元素 | `FALSE` |
| `MODE` | 展平对象、数组或两者 | `'BOTH'` |
| `LATERAL` | 允许 `INPUT` 引用 `FROM` 子句中位于 `FLATTEN` 之前的表的列。参见[展平每一行的列](#flattening-a-column-of-each-row)。 | 可选 |

## 输出列

| 列 | 说明 |
|--------|-------------|
| `SEQ` | 输入的序列号 |
| `KEY` | 展开值的键（如果没有则为 NULL） |
| `PATH` | 展平元素的路径 |
| `INDEX` | 数组索引（对于对象为 NULL） |
| `VALUE` | 展平元素的值 |
| `THIS` | 正在被展平的元素 |

**注意：** 使用 `LATERAL` 时，`SELECT *` 还会返回位于 `FLATTEN` 之前的表的列。

## 示例

### 基本展平

```sql
-- Flatten a JSON object with nested structures
SELECT * FROM FLATTEN(
  INPUT => PARSE_JSON(
    '{"name": "John", "languages": ["English", "Spanish"], "address": {"city": "New York"}}'
  )
);
```

结果是顶层键被展平：

```text
| seq | key       | path      | index | value                | this                 |
|-----|-----------|-----------|-------|----------------------|----------------------|
| 1   | name      | name      | NULL  | "John"               | {original JSON}      |
| 1   | languages | languages | NULL  | ["English","Spanish"]| {original JSON}      |
| 1   | address   | address   | NULL  | {"city":"New York"}  | {original JSON}      |
```

### 使用 PATH 参数

```sql
-- Flatten only the languages array by specifying the PATH
SELECT * FROM FLATTEN(
  INPUT => PARSE_JSON(
    '{"name": "John", "languages": ["English", "Spanish"]}'
  ),
  PATH => 'languages'
);
```

结果是数组元素被展平：

```text
| seq | key  | path         | index | value     | this               |
|-----|------|--------------|-------|-----------|-------------------|
| 1   | NULL | languages[0] | 0     | "English" | ["English","Spanish"] |
| 1   | NULL | languages[1] | 1     | "Spanish" | ["English","Spanish"] |
```

### 递归展平

```sql
-- Recursively flatten nested objects and arrays
SELECT * FROM FLATTEN(
  INPUT => PARSE_JSON(
    '{"name": "John", "address": {"city": "New York", "zip": 10001}}'
  ),
  RECURSIVE => TRUE
);
```

结果是嵌套对象被展平：

```text
| seq | key     | path         | index | value       | this            |
|-----|---------|--------------|-------|-------------|-----------------|
| 1   | name    | name         | NULL  | "John"      | {original JSON} |
| 1   | address | address      | NULL  | {"city":...}| {original JSON} |
| 1   | city    | address.city | NULL  | "New York"  | {"city":...}    |
| 1   | zip     | address.zip  | NULL  | 10001       | {"city":...}    |
```

### 使用 LATERAL FLATTEN

```sql
-- Use LATERAL FLATTEN to transform a JSON array into rows
-- The input is a constant, so LATERAL is optional in this query
SELECT 
  f.value:item::STRING AS item_name,
  f.value:price::FLOAT AS price
FROM 
  LATERAL FLATTEN(
    INPUT => PARSE_JSON('[
      {"item":"coffee", "price":2.50}, 
      {"item":"donut", "price":1.20}
    ]')
  ) f;
```

结果：

```text
| item_name | price |
|-----------|-------|
| coffee    | 2.5   |
| donut     | 1.2   |
```

### 展平每一行的列 {/* #flattening-a-column-of-each-row */}

JSON 数据存放在表的列中时，使用 `LATERAL`。`FLATTEN` 会对它前面的表的每一行各执行一次，把该行的数组展开为多行。每个输出行都保留其来源行的列。

```sql
CREATE TABLE orders (order_id INT, items VARIANT);

INSERT INTO orders VALUES
  (1, PARSE_JSON('[{"item":"coffee","qty":2},{"item":"donut","qty":1}]')),
  (2, PARSE_JSON('[{"item":"tea","qty":3}]')),
  (3, PARSE_JSON('[]'));

SELECT
  o.order_id,
  f.index,
  f.value:item::STRING AS item,
  f.value:qty::INT AS qty
FROM orders o, LATERAL FLATTEN(INPUT => o.items) f
ORDER BY o.order_id, f.index;
```

结果：

```text
| order_id | index | item   | qty |
|----------|-------|--------|-----|
| 1        | 0     | coffee | 2   |
| 1        | 1     | donut  | 1   |
| 2        | 0     | tea    | 3   |
```

订单 3 的数组为空，因此不返回任何行。要保留该订单，请设置 `OUTER => TRUE`：

```sql
SELECT
  o.order_id,
  f.index,
  f.value:item::STRING AS item,
  f.value:qty::INT AS qty
FROM orders o, LATERAL FLATTEN(INPUT => o.items, OUTER => TRUE) f
ORDER BY o.order_id, f.index;
```

结果：

```text
| order_id | index | item   | qty  |
|----------|-------|--------|------|
| 1        | 0     | coffee | 2    |
| 1        | 1     | donut  | 1    |
| 2        | 0     | tea    | 3    |
| 3        | NULL  | NULL   | NULL |
```

:::note
写上 `LATERAL`，并在 `FROM` 子句中把表写在它之前。否则查询会失败，并报类似 `column items doesn't exist` 的错误。
:::
