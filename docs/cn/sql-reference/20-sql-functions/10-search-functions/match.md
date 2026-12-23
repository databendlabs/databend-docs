---
title: MATCH
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`MATCH`用于全文检索包含指定关键词的行，仅在 `WHERE` 子句中使用。

:::info
Databend 的 `MATCH` 函数参考了 Elasticsearch 的 [MATCH](https://www.elastic.co/guide/en/elasticsearch/reference/current/sql-functions-search.html#sql-functions-search-match) 设计。
:::

## 语法

```sql
MATCH(<column_or_expr>, '<keywords>'[, '<options>'])
MATCH('<columns>', '<keywords>'[, '<options>'])
```

- `<column_or_expr>`：已建倒排索引的列名（如 `summary`），或与索引 [`STORED` 列](/guides/query/acceleration/stored-column)一致的表达式（如 `payload['title']::STRING`）。
- `'<columns>'`：多个索引列组成的字符串，以逗号分隔；可在列名后加 `^<boost>` 提高权重（如 `'summary^2, tags'`）。
- `<keywords>`：待检索的关键词；词尾可加 `*` 进行前缀匹配（如 `rust*`）。
- `<options>`：可选检索参数，多个 `key=value` 以分号分隔。

## 选项

| 选项 | 可选值 | 说明 | 示例 |
|------|--------|------|------|
| `fuzziness` | `1` 或 `2` | 允许关键词存在拼写误差（编辑距离 1 或 2），用于模糊纠错。 | `MATCH('summary, tags', 'pedestrain', 'fuzziness=1')` 可匹配包含 `pedestrian` 的记录。 |
| `operator` | `OR`（默认）或 `AND` | 多个关键词之间的默认组合关系。 | `MATCH('summary, tags', 'traffic light red', 'operator=AND')` 要求同时包含所有词。 |
| `lenient` | `true` 或 `false` | 设为 `true` 时忽略查询语法错误并返回空结果。 | `MATCH('summary, tags', '()', 'lenient=true')` 返回空结果而不报错。 |

## 示例

以下示例为行车记录仪的画面摘要与标签建立全文索引，并进行关键词与模糊检索。

### 建表并写入测试数据

```sql
CREATE OR REPLACE TABLE frame_notes (
  id INT,
  camera STRING,
  summary STRING,
  tags STRING,
  INVERTED INDEX idx_notes (summary, tags)
);

INSERT INTO frame_notes VALUES
  (1, 'dashcam_front',
      'Green light at Market & 5th with pedestrian entering the crosswalk',
      'downtown commute green-light pedestrian'),
  (2, 'dashcam_front',
      'Vehicle stopped at Mission & 6th red traffic light with cyclist ahead',
      'stop urban red-light cyclist'),
  (3, 'dashcam_front',
      'School zone caution sign in SOMA with pedestrian waiting near crosswalk',
      'school-zone caution pedestrian');
```

### 多词同时命中（AND）

```sql
SELECT id, summary
FROM frame_notes
WHERE MATCH('summary, tags', 'traffic light red', 'operator=AND');
-- 返回 id 2
```

### 权重加权与模糊纠错

```sql
SELECT id, summary
FROM frame_notes
WHERE MATCH('summary^2, tags', 'pedestrain', 'fuzziness=1');
-- 返回 id 1 和 3
```
