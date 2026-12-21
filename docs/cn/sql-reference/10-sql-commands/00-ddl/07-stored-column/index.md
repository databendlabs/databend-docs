---
title: 存储计算列（Stored Column）
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

存储计算列（`AS (<expr>) STORED`）可将确定性标量表达式与高频 `VARIANT` 路径持久化为强类型列式数据，提供独立的列级 Zone Map 与 Bloom 裁剪、二级索引能力以及免改 SQL 的[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)。

在默认的 Parquet Fuse 表上，通过 `ALTER TABLE` 添加 `STORED` 列是纯元数据秒级操作；历史数据块可通过 [`REFRESH STORED COLUMN`](refresh-stored-column.md) 增量回填为旁路列组文件，无需重写原始基线 Parquet 文件。

## 存储计算列管理

| 命令 | 描述 |
|------|------|
| [CREATE STORED COLUMN](create-stored-column.md) | 建表时定义 `STORED` 存储计算列，并支持透明表达式改写 |
| [ALTER STORED COLUMN](alter-stored-column.md) | 在已有表上以 0-IO 秒级新增、原地转换（`DROP STORED`）或删除 `STORED` 列 |
| [REFRESH STORED COLUMN](refresh-stored-column.md) | 为历史数据块增量物化 `STORED` 计算列（写入旁路列组文件） |

## 相关主题

- [存储计算列查询加速指南](/guides/query/acceleration/stored-column)
- [自动虚拟列与 STORED 计算列如何选择](/guides/query/acceleration/virtual-column#virtual-column-vs-stored-computed-column)
