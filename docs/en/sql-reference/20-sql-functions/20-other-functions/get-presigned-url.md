---
title: GET_PRESIGNED_URL
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: Unreleased"/>

Generates a temporary HTTP download URL for a file in a stage.

Use `GET_PRESIGNED_URL` to pass staged files to external UDFs, UDTFs, or HTTP clients without sharing storage credentials.

## Syntax

```sql
GET_PRESIGNED_URL(@<stage>, <relative_path> [, <expire_secs>])
GET_PRESIGNED_URL('@<stage>', <relative_path> [, <expire_secs>])
```

## Arguments

| Argument | Description |
|----------|-------------|
| `@<stage>` / `'@<stage>'` | Stage name starting with `@` (for example, `@my_stage` or `@~`). Must not include a subpath. |
| `<relative_path>` | File path relative to the stage. Must point to a file, not a directory ending with `/`. |
| `<expire_secs>` | Optional URL lifetime in seconds (positive integer). Defaults to `3600`. |

## Return Type

`VARCHAR`. Returns `NULL` if any argument is `NULL`.

## Usage Notes

- Works with internal, user (`@~`), and external stages.
- Requires `READ` privilege on the stage.
- Each query generates a fresh URL (results are not cached).

## Related Stage Functions

| Method | Best For |
|--------|----------|
| `GET_PRESIGNED_URL()` | Generate download URLs in SQL queries and external UDF/UDTF calls |
| [`PRESIGN`](/sql/sql-commands/ddl/stage/presign) | Generate single-file `DOWNLOAD` or `UPLOAD` URLs (with HTTP method and headers) |
| [`READ_FILE()`](read-file.md) | Read small staged files directly as `BINARY` in SQL |

## Examples

### Single File

```sql
SELECT GET_PRESIGNED_URL(@my_stage, 'reports/q1.csv');
SELECT GET_PRESIGNED_URL('@my_stage', 'reports/q1.csv', 600);
SELECT GET_PRESIGNED_URL(@~, 'notes/sample.txt', 180);
```

### Batch Processing with External UDF / UDTF

```sql
-- Pass a temporary URL per file to an external UDF
SELECT
    f.name,
    parse_file(GET_PRESIGNED_URL(@my_stage, f.name, 600)) AS parsed
FROM LIST_STAGE(LOCATION => '@my_stage/incoming/') AS f
ORDER BY f.name;

-- Pass a temporary URL to an external UDTF
SELECT *
FROM parse_file_udtf(GET_PRESIGNED_URL(@my_stage, 'reports/q1.csv', 300));
```
