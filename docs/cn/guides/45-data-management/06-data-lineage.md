---
title: 数据血缘（Data Lineage）
sidebar_label: 数据血缘
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.935"/>

<EEFeature featureName='Data Lineage'/>

数据血缘（Data Lineage）自动记录表、视图、Stage 与衍生列之间的上下游依赖关系，便于研发团队与 AI Agent 评估字段变更影响范围并追溯指标来源。

## 1. 启用数据血缘 {/* #启用数据血缘 */}

<span id="enable-data-lineage" />

Databend Cloud 默认自动开启数据血缘（控制台 **Data → Databases → 表 → Lineage** 标签页）。私有化部署需在所有 Query 节点的 `databend-query.toml` 中启用 `[lineage]` 并重启节点（详见 [Query 配置参考](/guides/self-hosted/references/node-config/query-config#lineage-section)）：

```toml title="databend-query.toml"
[lineage]
on = true
# 可选：血缘保留时长（单位小时，默认永久保留）
# retention = 720
```

启用后，引擎会自动记录 `CREATE TABLE ... AS SELECT`、`CREATE VIEW`、`INSERT ... SELECT`、多表 `INSERT`、`REPLACE`、`MERGE` 与 `COPY INTO` 产生的对象级与列级血缘（`Stream` 会自动解析至其底层源表）。

## 2. 使用 SQL 查询血缘（`GET_LINEAGE`）

通过表函数 [`GET_LINEAGE`](/sql/sql-functions/table-functions/get-lineage) 查询上下游依赖（支持 `'TABLE'` 或 `'COLUMN'` 粒度、`'UPSTREAM'` 或 `'DOWNSTREAM'` 方向，最多遍历 `5` 跳）：

```sql
-- 1. 查询上游 2 跳的表/视图/Stage 依赖
SELECT distance, source_object_database, source_object_name, target_object_name
FROM GET_LINEAGE('analytics.agg_customer_sales', 'TABLE', 'UPSTREAM', 2)
ORDER BY distance;

-- 2. 追溯衍生指标或标签列的上游源字段
SELECT distance, source_object_name, source_column_name, target_object_name, target_column_name
FROM GET_LINEAGE('analytics.customer_segments.segment', 'COLUMN', 'UPSTREAM', 2)
ORDER BY distance;

-- 3. 为启用血缘前已存在的视图补齐血缘（需全局 SUPER 权限）
REFRESH LINEAGE FOR ALL VIEWS DRY RUN;
REFRESH LINEAGE FOR ALL VIEWS;
```

## 3. OpenMetadata 导出与限制

- **导出至 OpenMetadata**：使用 [databend-openmetadata-ingestion](https://github.com/databendcloud/databend-openmetadata-ingestion) 将库表元数据与表级/列级血缘推送至 [OpenMetadata](https://open-metadata.org)（请先运行 `metadata` 再运行 `lineage`）。
- **适用边界**：`GET_LINEAGE` 最多遍历 5 跳；不包含 `system` 与 `information_schema` 系统源；Stage 仅参与对象级血缘；外部目录（External Catalog）仅作为端点展示不再继续向外展开；查询结果仅包含当前角色有权限查看的对象。
