---
title: Task 任务调度
sidebar_label: Task 任务调度
---

[`TASK`](/sql/sql-commands/ddl/task/ddl-create_task) 支持按固定间隔、CRON 表达式或 `AFTER` 上下游依赖链（DAG）自动调度 SQL，并可配合 [`STREAM_STATUS`](/sql/sql-functions/table-functions/stream-status) 实现**仅当有新数据时才唤醒计算集群**。

## 1. 核心配置参数 {/* #tasks */}

| 子句 | 示例 | 说明 |
|------|------|------|
| `WAREHOUSE` | `WAREHOUSE = 'etl_wh'` | 执行该任务的计算集群名称（**必填**） |
| `SCHEDULE` | `SCHEDULE = 5 MINUTE` 或 `SCHEDULE = USING CRON '0 * * * * *' 'UTC'` | 固定时间间隔或 6 位 CRON 计划（仅根任务配置） |
| `AFTER` | `AFTER etl.task_load_bronze` | 将子任务挂载到父任务成功后立即串联执行 |
| `WHEN` | `WHEN STREAM_STATUS('etl.bronze_stream') = TRUE` | 守卫条件为 `FALSE` 时直接跳过本次执行，不启动计算集群 |
| `SUSPEND_TASK_AFTER_NUM_FAILURES` | `SUSPEND_TASK_AFTER_NUM_FAILURES = 3` | 连续失败 N 次后自动暂停任务 |

## 2. Bronze → Silver 级联任务 DAG 实战

```sql
CREATE DATABASE IF NOT EXISTS etl;

-- 根任务（Bronze）：每 5 分钟幂等加载对象存储中的新增 Parquet 文件
CREATE OR REPLACE TASK etl.task_load_bronze
    WAREHOUSE = 'etl_wh'
    SCHEDULE = 5 MINUTE
    SUSPEND_TASK_AFTER_NUM_FAILURES = 3
AS
COPY INTO etl.bronze_orders
FROM @raw_stage/orders/
PATTERN = '.*[.]parquet'
FILE_FORMAT = (TYPE = PARQUET);

-- 子任务（Silver）：父任务成功后触发，且仅当 Stream 有新变更时按主键去重 MERGE
CREATE OR REPLACE TASK etl.task_merge_silver
    WAREHOUSE = 'etl_wh'
    AFTER etl.task_load_bronze
    WHEN STREAM_STATUS('etl.bronze_orders_stream') = TRUE
AS
MERGE INTO etl.silver_orders AS t
USING (
    SELECT order_id, customer_id, status, amount, updated_at
    FROM (
        SELECT *,
               ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
        FROM etl.bronze_orders_stream
    )
    WHERE rn = 1
) AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.updated_at >= t.updated_at THEN
    UPDATE SET t.customer_id = s.customer_id, t.status = s.status, t.amount = s.amount, t.updated_at = s.updated_at
WHEN NOT MATCHED THEN
    INSERT (order_id, customer_id, status, amount, updated_at)
    VALUES (s.order_id, s.customer_id, s.status, s.amount, s.updated_at);

-- 新建任务默认处于暂停状态；启动 DAG 时请先 RESUME 子任务，再 RESUME 根任务
ALTER TASK etl.task_merge_silver RESUME;
ALTER TASK etl.task_load_bronze RESUME;
```

## 3. 监控与修改 Task

```sql
-- 查看任务运行状态与依赖关系
SHOW TASKS IN etl;

-- 查看最近 10 次执行耗时、Query ID 与异常信息
SELECT * FROM TASK_HISTORY(TASK_NAME => 'task_merge_silver', RESULT_LIMIT => 10);

-- 修改调度频率或暂停任务（注意：执行 MODIFY AS 修改 SQL 后任务会自动暂停，需重新 RESUME）
ALTER TASK etl.task_load_bronze SET SCHEDULE = 1 MINUTE;
ALTER TASK etl.task_load_bronze SUSPEND;
```

- 在 `STREAM_STATUS('db.stream')` 中请始终带上数据库名前缀。
- 在 Databend Cloud 控制台也可使用 [Task Flow](/guides/cloud/resources/task-flow) 可视化编排多步 SQL DAG 与告警通知。
