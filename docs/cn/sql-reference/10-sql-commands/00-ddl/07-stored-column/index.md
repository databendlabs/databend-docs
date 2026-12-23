---
title: 存储计算列（Stored Column）
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='COMPUTED COLUMN'/>

存储计算列（`AS (<expr>) STORED`）会在数据写入时预先算好表达式与高频 `VARIANT` 路径并按列存储，支持独立的 Zone Map 与 Bloom 裁剪、二级索引，以及免改 SQL 的[透明表达式改写](create-stored-column.md#transparent-expression-rewrite)。

为存量表新增 `STORED` 列会立即生效，无需重写表数据；历史数据可通过 [`REFRESH STORED COLUMN`](refresh-stored-column.md) 在线分批回填。

## 存储计算列管理

| 命令 | 描述 |
|------|------|
| [CREATE STORED COLUMN](create-stored-column.md) | 建表时定义 `STORED` 存储计算列 |
| [ALTER STORED COLUMN](alter-stored-column.md) | 在已有表上新增、转为普通列（`DROP STORED`）或删除 `STORED` 列 |
| [REFRESH STORED COLUMN](refresh-stored-column.md) | 在线分批回填历史数据的 `STORED` 列 |

## 相关主题

- [存储计算列查询加速指南](/guides/query/acceleration/stored-column)
- [虚拟列与 STORED 计算列如何选型](/guides/query/acceleration/virtual-column#virtual-column-vs-stored-computed-column)
