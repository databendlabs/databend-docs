---
title: 虚拟列（Virtual Column）
sidebar_label: 虚拟列
sidebar_position: 3
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

虚拟列（`enable_virtual_column = true`，自 v1.2.832 起默认开启）会在写入时自动把 [`VARIANT`](/sql/sql-reference/data-types/variant) JSON 文档中的子路径提取为强类型列式旁路文件（`_vb_v2`），零 DDL 即可让半结构化 JSON 查询获得列存扫描速度。

## 适用场景

- **字段动态变化、难以预先固定表结构的 JSON 数据**：Webhook、埋点日志、CDC 变更载荷或第三方 API 事件直接写入 `VARIANT` 列，新增嵌套字段无需改表。
- **宽 JSON 文档上的即席探索分析**：从包含数十上百个字段的 JSON 中按需查询少量嵌套属性（如 `payload['service']`、`payload['tags'][0]`），只读取对应路径的列式旁路文件。
- **存量 `VARIANT` 历史表零改造提速**：对开启前已写入的数据，通过 [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) 在线补建旁路文件，无需重写原始 Parquet 文件。

## 快速上手

```sql
-- 1. 直接将 JSON 写入 VARIANT 列（写入时自动生成虚拟列旁路文件）
CREATE TABLE app_events (
  id      BIGINT,
  payload VARIANT
);

INSERT INTO app_events VALUES
  (1, '{"service": "checkout", "latency_ms": 42, "tags": ["prod", "us-east"]}'),
  (2, '{"service": "search",   "latency_ms": 15, "tags": ["prod", "eu-west"]}');

-- 可选：为历史存量数据块分批补建虚拟列
-- REFRESH VIRTUAL COLUMN ON app_events LIMIT 1000;

-- 2. 查看自动发现的路径与推断列类型
SHOW VIRTUAL COLUMNS WHERE table = 'app_events' AND database = 'default';

-- 3. 通过 EXPLAIN 确认命中虚拟列（`virtual columns: [payload['service'], ...]`）
EXPLAIN
SELECT payload['service'], payload['latency_ms'], payload['tags'][0]
FROM app_events;
```

## 自动虚拟列与 STORED 计算列如何选择 {/* #virtual-column-vs-stored-computed-column */}

两者均用于加速半结构化查询，且可在同一张表上并存（当原始 `VARIANT` 读取超过扫描字节 `50%` 时，`EXPLAIN ANALYZE` 会主动给出优化提示）：

| 维度 | 自动虚拟列（Virtual Column） | [`STORED` 存储计算列](02-stored-column.md) |
|------|------------------------------|--------------------------------------------|
| **最佳适用场景** | 字段动态演进、即席探索路径多的半结构化 JSON | 稳定的高频过滤/关联/聚合核心键与派生业务指标 |
| **定义方式** | 零 DDL，写入时自动识别并提取 JSON 路径 | 显式强类型列，通过 [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) 或 `0`-IO [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) 定义 |
| **支持表达式** | `VARIANT` 对象字段与数组下标路径 | 任意确定性标量表达式（`VARIANT` 路径、算术/字符串函数、`ARRAY` Lambda 等） |
| **索引与改写能力** | 列式旁路投影与裁剪 | 独立 Zone Map 与 Bloom 裁剪、`CLUSTER BY` / `PARTITION BY`、二级索引，以及免改 SQL 的[透明表达式改写](/sql/sql-commands/ddl/stored-column/create-stored-column#transparent-expression-rewrite) |

## 相关命令

| 命令 | 用途 |
|------|------|
| [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) | 为历史数据块增量构建 `_vb_v2` 旁路文件（支持 `LIMIT` 与 `OVERWRITE`） |
| [`SHOW VIRTUAL COLUMNS`](/sql/sql-commands/ddl/virtual-column/show-virtual-columns) | 查看已提取的虚拟列路径及推断类型 |
| [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) | 在关闭 `enable_virtual_column = false` 后于元数据层卸载 `_vb_v2` 旁路文件（`0` 基础块重写）并清理过期侧车文件 |
| [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) | 一键清理全租户过期快照与不再被引用的虚拟列侧车文件 |
| [`FUSE_VIRTUAL_COLUMN()`](/sql/sql-functions/system-functions/fuse_virtual_column) | 查看块级虚拟列元数据详情 |
