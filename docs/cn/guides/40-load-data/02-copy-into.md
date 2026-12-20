---
title: COPY INTO 批量导入
sidebar_label: COPY INTO 批量导入
---

使用 [`COPY INTO <table>`](/sql/sql-commands/dml/dml-copy-into-table) 从 [Stage](./01-stages.md)、对象存储 URI 或 HTTPS 地址高吞吐批量加载 Parquet、NDJSON、CSV、TSV、ORC 与 Avro 文件，天然支持已加载文件幂等跳过与导入时内联 SQL 转换。

## 1. 支持的文件格式

| 格式 | `TYPE` | 常用格式参数 | 生产建议 |
|------|--------|--------------|----------|
| **Parquet** | `PARQUET` | 自动识别列式 Schema 与压缩 | 生产分析与数据湖入库**首选**（推荐单文件 50～200 MB） |
| **NDJSON** | `NDJSON` | `COMPRESSION = AUTO \| GZIP \| ZSTD` | 半结构化 JSON Lines 事件日志与 `VARIANT` 列 |
| **CSV / TSV** | `CSV` / `TSV` | `FIELD_DELIMITER`、`RECORD_DELIMITER`、`SKIP_HEADER = 1`、`QUOTE`、`COMPRESSION = AUTO` | 关系表文本导出与通用平面文件 |
| **ORC / Avro** | `ORC` / `AVRO` | 自动解析文件内嵌 Schema | Hadoop/Hive 与 Kafka Schema Registry 归档文件 |

全部格式选项详见[输入与输出文件格式](/sql/sql-reference/file-format-options)。

## 2. 生产级控制参数与幂等机制

| 参数 | 默认行为 | 生产使用建议 |
|------|----------|--------------|
| *（幂等去重）* | 自动追踪已加载文件 | `COPY INTO` 记录文件元数据并自动跳过已加载文件，天然支持定时重跑 |
| `FORCE = TRUE` | `FALSE` | 强制重新加载所有匹配文件（注意避免产生重复数据） |
| `PURGE = TRUE` | `FALSE` | 加载成功后立即从 Stage 中删除源文件，适合临时中转目录 |
| `ON_ERROR` | `ABORT_STATEMENT` | 设为 `'CONTINUE'` 或 `'SKIP_FILE_<N>'` 可跳过脏数据行/文件而不中断整批任务 |
| `SIZE_LIMIT` / `MAX_FILES` | 不限制 | 限制单次 `COPY INTO` 处理的最大字节数或文件数，控制单批内存与执行时长 |

```sql
-- 幂等批量加载 Parquet，并限制单批处理文件上限
COPY INTO orders
FROM @raw_stage/2026/
PATTERN = 'orders_2026.*[.]parquet'
FILE_FORMAT = (TYPE = PARQUET)
MAX_FILES = 1000
PURGE = FALSE;

-- 加载 Gzip 压缩 CSV，自动跳过格式异常的脏数据行
COPY INTO orders_staging
FROM @raw_stage/csv/
FILES = ('orders_jan.csv.gz', 'orders_feb.csv.gz')
FILE_FORMAT = (TYPE = CSV FIELD_DELIMITER = ',' SKIP_HEADER = 1 COMPRESSION = GZIP)
ON_ERROR = CONTINUE;
```

## 3. 导入时内联 SQL 转换 {/* #transform-on-load */}

在 `COPY INTO` 中直接嵌套 `FROM (SELECT ... FROM @stage)`，单次扫描即可完成列裁剪、顺序重排、类型转换、JSON 键值提取与指标计算，无需落地临时中转表：

```sql
COPY INTO orders (order_id, customer_id, status, amount, created_at)
FROM (
    SELECT
        $1:order_id::BIGINT,
        $1:customer.id::BIGINT,
        LOWER($1:status::VARCHAR),
        ($1:cents::DECIMAL(18, 2)) / 100,
        TO_TIMESTAMP($1:ts::VARCHAR)
    FROM @raw_stage/events_ndjson/
)
PATTERN = '.*[.]ndjson[.]gz'
FILE_FORMAT = (TYPE = NDJSON COMPRESSION = GZIP);
```
