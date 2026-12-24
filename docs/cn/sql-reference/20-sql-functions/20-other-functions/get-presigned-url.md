---
title: GET_PRESIGNED_URL
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: Unreleased"/>

为 Stage 中的文件生成临时 HTTP 下载 URL。

使用 `GET_PRESIGNED_URL` 将 Stage 文件交给外部 UDF、UDTF 或 HTTP 客户端读取，无需暴露存储凭证。

## 语法

```sql
GET_PRESIGNED_URL(@<stage>, <relative_path> [, <expire_secs>])
GET_PRESIGNED_URL('@<stage>', <relative_path> [, <expire_secs>])
```

## 参数

| 参数 | 说明 |
|------|------|
| `@<stage>` / `'@<stage>'` | 以 `@` 开头的 Stage 名称（如 `@my_stage` 或 `@~`），不能包含子路径。 |
| `<relative_path>` | 相对于该 Stage 的文件路径。必须指向文件，不能以 `/` 结尾。 |
| `<expire_secs>` | 可选的有效期（正整数，单位秒），默认为 `3600`。 |

## 返回类型

`VARCHAR`。任一参数为 `NULL` 时返回 `NULL`。

## 使用说明

- 支持内部 Stage、用户 Stage（`@~`）和外部 Stage。
- 需要具备该 Stage 的 `READ` 权限。
- 每次查询都会生成新的 URL（结果不缓存）。

## 相关方式对比

| 方式 | 适用场景 |
|------|----------|
| `GET_PRESIGNED_URL()` | 在 SQL 查询和外部 UDF/UDTF 中批量生成下载 URL |
| [`PRESIGN`](/sql/sql-commands/ddl/stage/presign) | 生成单文件 `DOWNLOAD` 或 `UPLOAD` 链接（含 HTTP 方法和请求头） |
| [`READ_FILE()`](read-file.md) | 在 SQL 中直接将小型 Stage 文件读取为 `BINARY` |

## 示例

### 单个文件

```sql
SELECT GET_PRESIGNED_URL(@my_stage, 'reports/q1.csv');
SELECT GET_PRESIGNED_URL('@my_stage', 'reports/q1.csv', 600);
SELECT GET_PRESIGNED_URL(@~, 'notes/sample.txt', 180);
```

### 结合外部 UDF / UDTF 批量处理

```sql
-- 向外部 UDF 逐文件传入临时下载链接
SELECT
    f.name,
    parse_file(GET_PRESIGNED_URL(@my_stage, f.name, 600)) AS parsed
FROM LIST_STAGE(LOCATION => '@my_stage/incoming/') AS f
ORDER BY f.name;

-- 向外部 UDTF 传入临时下载链接
SELECT *
FROM parse_file_udtf(GET_PRESIGNED_URL(@my_stage, 'reports/q1.csv', 300));
```
