---
title: 数据管道（增量 ETL）
sidebar_label: 数据管道
---

无需引入外部调度系统，直接在 Databend 仓内构建事务级 **Bronze → Silver → Gold** 增量处理流水线：用 **Stream 变更流**零拷贝捕获行级增量，用 **Task 任务调度**按定时计划或上下游依赖（DAG）在有新数据时触发 SQL 计算，用 **动态表** 物化多表关联报表。

```mermaid
flowchart LR
  B["Bronze 原始表"] -->|"Stream 变更流"| T["Task 任务调度 / DAG\n(MERGE 去重与清洗)"]
  T --> SV["Silver 明细表"]
  SV -->|"动态表 / 物化视图"| G["Gold 应用层\n(SQL 分析 + 混合检索)"]
```

## 选择合适的计算原语

| 指南 / 方案 | 触发与更新机制 | 多表关联与 `MERGE` | 典型场景 |
|-------------|----------------|--------------------|----------|
| [**Stream 变更流**](./01-streams.md) | 事务级增量游标（通过 DML 或 `WITH CONSUME` 推进） | 支持（含多 Stream 增量 `JOIN`） | 不复制底层文件，精准捕获表上的 `INSERT` / `UPDATE` / `DELETE` |
| [**Task 任务调度**](./02-tasks.md) | 固定间隔、CRON、`AFTER` 依赖链 + `WHEN STREAM_STATUS(...)` | 支持任意 SQL（`MERGE`、`INSERT`、存储过程） | 自动化编排 Bronze → Silver 主键去重合并与文档向量入库流水线 |
| [**动态表**](./03-dynamic-tables.md) | 显式执行 `REFRESH DYNAMIC TABLE`（原子全量重算） | 支持 | 批量入库后统一刷新的多表关联宽表与指标报表 |
| [**SQL 脚本与变量**](./04-sql-scripting.md) | 调用时执行：`EXECUTE IMMEDIATE`、`CALL PROCEDURE` 或 Task | 支持任意 SQL，可配合变量、`IF`、循环和动态 SQL | 参数化查询、定时数据检查，以及可复用的存储过程 |
| [**物化视图**](/sql/sql-commands/ddl/view/materialized-view) | 写入时自动增量更新 | 仅单张底表 | 每次写入后需立即可见的单表实时预聚合 |
| [**dbt-databend**](/integrations/data-ingestion/dbt) | `dbt run` / CI 流水线 | 模块化 SQL 模型与质量断言 | 需要 Git 版本管理与字段测试的数仓建模工程 |
