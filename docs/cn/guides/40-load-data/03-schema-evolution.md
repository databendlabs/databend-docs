---
title: 表结构自动演进（Schema Evolution）
sidebar_label: 表结构自动演进
---

在 Fuse 表上开启 `ENABLE_SCHEMA_EVOLUTION = true` 后，[`COPY INTO`](./02-copy-into.md) 加载 **Parquet** 或 **NDJSON** 文件时会自动将源文件中新增的字段追加为目标表末尾的可空列。

## 1. 启用并执行结构演进 {/* #schema-evolution */}

> 执行导入的角色需同时具备目标表的 `INSERT` 与 `ALTER` 权限，以便引擎在写入前自动追加新列。

```sql
-- 在建表时或已有表上开启结构演进
CREATE TABLE events (id BIGINT) ENABLE_SCHEMA_EVOLUTION = true;
-- 或：ALTER TABLE events SET OPTIONS (ENABLE_SCHEMA_EVOLUTION = true);

-- Parquet：直接从 Parquet 文件尾部元数据推断新增列
COPY INTO events
FROM @raw_stage/parquet_batches/
FILE_FORMAT = (TYPE = PARQUET MISSING_FIELD_AS = FIELD_DEFAULT);

-- NDJSON：通过采样记录推断顶层新增字段
COPY INTO events
FROM @raw_stage/ndjson_batches/
FILE_FORMAT = (TYPE = NDJSON MISSING_FIELD_AS = FIELD_DEFAULT)
SCHEMA_EVOLUTION = (
    SAMPLE_FILES = AUTO,
    SAMPLE_RECORDS_PER_FILE = AUTO,
    SAMPLE_TOTAL_RECORDS = AUTO
);
```

## 2. NDJSON 采样与类型推断规则

- **默认采样范围（`AUTO`）**：默认最多采样 `64` 个文件、单文件 `1,000` 条记录、总计 `10,000` 条记录。若新字段在后排记录中稀疏出现，请将上述三项显式调大为正整数后重试。
- **浅层推断**：顶层 JSON 标量自动映射为 SQL 标量类型（整数与浮点冲突合并为 `DOUBLE`，不同标量冲突合并为 `VARCHAR`）；嵌套 JSON 对象与数组统一追加为 `VARIANT` 列而不递归展开。`NULL` 样本仅标记可空，不会覆盖后续非空值的类型推断。
- **大小写匹配**：列名默认不区分大小写；如需严格区分，附加 `COLUMN_MATCH_MODE = CASE_SENSITIVE`。

## 3. 限制说明

- 仅支持 **Parquet** 与 **NDJSON** 文件。
- 仅在表末尾追加可空新列（不包含该字段的旧文件对应行填充 `NULL`）。
- 不支持已有列类型的自动宽化（如 `INT` 自动升为 `BIGINT`），也不自动删除或重命名列。
