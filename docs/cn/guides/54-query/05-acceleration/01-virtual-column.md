---
title: 虚拟列（Virtual Column）
sidebar_label: 虚拟列
sidebar_position: 3
---

import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

虚拟列会在数据写入时自动提取 [`VARIANT`](/sql/sql-reference/data-types/variant) JSON 中的高频路径并按列存储，无需改表或额外配置即可加速半结构化 JSON 查询。

## 适用场景

- **结构经常变化的 JSON 数据**：Webhook、埋点日志、CDC 变更或第三方接口数据直接写入 `VARIANT` 列，上游增减字段无需改表。
- **宽 JSON 即席探索**：从几十上百个字段的 JSON 中按需查询少数嵌套属性（如 `payload['service']`、`payload['tags'][0]`），避免每次扫描整段 JSON。
- **存量表零改造提速**：对早期写入的数据，可通过 [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) 在线补建虚拟列，无需重写表数据。

## 快速上手

```sql
-- 1. 直接将 JSON 写入 VARIANT 列（写入时自动生成虚拟列）
CREATE TABLE app_events (
  id      BIGINT,
  payload VARIANT
);

INSERT INTO app_events VALUES
  (1, '{"service": "checkout", "latency_ms": 42, "tags": ["prod", "us-east"]}'),
  (2, '{"service": "search",   "latency_ms": 15, "tags": ["prod", "eu-west"]}');

-- 可选：为早期存量数据分批补建虚拟列
-- REFRESH VIRTUAL COLUMN ON app_events LIMIT 1000;

-- 2. 查看自动提取的路径与推断类型
SHOW VIRTUAL COLUMNS WHERE table = 'app_events' AND database = 'default';

-- 3. 通过 EXPLAIN 确认命中虚拟列（`virtual columns: [payload['service'], ...]`）
EXPLAIN
SELECT payload['service'], payload['latency_ms'], payload['tags'][0]
FROM app_events;
```

## 虚拟列与 STORED 计算列如何选型 {/* #virtual-column-vs-stored-computed-column */}

两者都能加速 `VARIANT` 查询，也可在同一张表上配合使用：

| 维度 | 虚拟列（Virtual Column） | [`STORED` 存储计算列](02-stored-column.md) |
|------|--------------------------|--------------------------------------------|
| **适用场景** | 字段动态变化、即席查询路径较多的 JSON | 稳定的高频过滤/关联/聚合字段与派生指标 |
| **配置方式** | 零 DDL，写入时自动提取 JSON 路径 | 通过 [`CREATE STORED COLUMN`](/sql/sql-commands/ddl/stored-column/create-stored-column) 或 [`ALTER STORED COLUMN`](/sql/sql-commands/ddl/stored-column/alter-stored-column) 显式定义 |
| **支持范围** | `VARIANT` 对象字段与数组下标路径 | 各类确定性计算表达式（JSON 路径、算术/字符串运算、日期解析、`ARRAY` Lambda 等） |
| **索引与改写** | 按列裁剪与读取 | 独立 Zone Map 与 Bloom 裁剪、`CLUSTER BY` / `PARTITION BY`、二级索引，以及免改 SQL 的[透明表达式改写](/sql/sql-commands/ddl/stored-column/create-stored-column#transparent-expression-rewrite) |

## 相关命令

| 命令 | 用途 |
|------|------|
| [`REFRESH VIRTUAL COLUMN`](/sql/sql-commands/ddl/virtual-column/refresh-virtual-column) | 为历史数据增量补建虚拟列（支持 `LIMIT` 与 `OVERWRITE`） |
| [`SHOW VIRTUAL COLUMNS`](/sql/sql-commands/ddl/virtual-column/show-virtual-columns) | 查看已提取的虚拟列路径及推断类型 |
| [`VACUUM VIRTUAL COLUMN FROM <table>`](/sql/sql-commands/maintenance/vacuum-all) | 回收指定表上不再使用的虚拟列空间 |
| [`VACUUM ALL`](/sql/sql-commands/maintenance/vacuum-all) | 一键回收全租户过期快照与未使用的存储空间 |
| [`system.virtual_columns`](/sql/sql-reference/system-tables/system-virtual-columns) | 查询各表已提取的虚拟列信息 |
