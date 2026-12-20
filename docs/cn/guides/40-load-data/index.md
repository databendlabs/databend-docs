---
title: 数据导入
sidebar_label: 数据导入
---

从对象存储、本地磁盘或 HTTPS 地址将数据批量导入 Databend，在入库时自动演进表结构，并按需导出结果文件。

| 指南 | 说明 |
|------|------|
| [**Stage 管理**](./01-stages.md) | 通过 `CONNECTION` + `STAGE` 接入 S3、OSS、COS、GCS、Azure 或 MinIO，支持文件上传、`PATTERN` 正则过滤与 SQL 直接探查 |
| [**COPY INTO 批量导入**](./02-copy-into.md) | 幂等批量导入 Parquet、NDJSON、CSV、TSV、ORC 与 Avro 文件，支持容错控制与导入时内联 `SELECT` 转换 |
| [**表结构自动演进**](./03-schema-evolution.md) | 导入字段动态新增的 Parquet 或 NDJSON 文件时自动扩展目标表列结构（`Schema Evolution`） |
| [**本地与 HTTP 导入**](./04-local-and-http.md) | 通过 `@_databend_load`（`BendSQL`、Python、JDBC）直传本地文件，或拉取远程 `https://` 文件 |
| [**数据导出**](./05-unload-data.md) | 将表或查询结果导出为 Parquet、CSV、TSV 或 NDJSON，并通过 `PRESIGN` 预签名链接下载 |

- **业务库 CDC 与消息流**：MySQL、PostgreSQL、TiDB、Kafka、S3 SQS 的全托管同步请参阅 [数据集成](/guides/cloud/data-integration)；Flink CDC、Debezium、Kafka、Vector 与 Airbyte 请参阅[生态集成](/integrations)。
- **仓内增量计算**：对新入库数据做增量去重与多层建模请参阅[数据管道](/guides/pipelines)。
