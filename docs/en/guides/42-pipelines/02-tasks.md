---
title: Tasks
sidebar_label: Tasks
---

A [`TASK`](/sql/sql-commands/ddl/task/ddl-create_task) automates SQL execution on an interval, on a CRON schedule, or as a dependency-chained DAG (`AFTER parent_task`)—waking compute warehouses **only** when [`STREAM_STATUS`](/sql/sql-functions/table-functions/stream-status) reports new data.

## 1. Key Task Parameters {/* #tasks */}

| Clause | Example | Purpose |
|--------|---------|---------|
| `WAREHOUSE` | `WAREHOUSE = 'etl_wh'` | Compute warehouse that executes the task (**required**) |
| `SCHEDULE` | `SCHEDULE = 5 MINUTE` or `SCHEDULE = USING CRON '0 * * * * *' 'UTC'` | Fixed interval or 6-field CRON schedule (root tasks only) |
| `AFTER` | `AFTER etl.task_load_bronze` | Chains a child task to run immediately after its parent succeeds |
| `WHEN` | `WHEN STREAM_STATUS('etl.bronze_stream') = TRUE` | Skips execution (and avoids warehouse spin-up) when false |
| `SUSPEND_TASK_AFTER_NUM_FAILURES` | `SUSPEND_TASK_AFTER_NUM_FAILURES = 3` | Auto-suspends the task after N consecutive failures |

## 2. End-to-End Bronze → Silver Task DAG

```sql
CREATE DATABASE IF NOT EXISTS etl;

-- Root Task (Bronze): Load new Parquet files from stage every 5 minutes
CREATE OR REPLACE TASK etl.task_load_bronze
    WAREHOUSE = 'etl_wh'
    SCHEDULE = 5 MINUTE
    SUSPEND_TASK_AFTER_NUM_FAILURES = 3
AS
COPY INTO etl.bronze_orders
FROM @raw_stage/orders/
PATTERN = '.*[.]parquet'
FILE_FORMAT = (TYPE = PARQUET);

-- Child Task (Silver): Runs AFTER task_load_bronze ONLY when bronze_orders_stream has new rows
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

-- Tasks start suspended; always RESUME child tasks BEFORE the root task
ALTER TASK etl.task_merge_silver RESUME;
ALTER TASK etl.task_load_bronze RESUME;
```

## 3. Monitor & Modify Tasks

```sql
-- View task states and schedules
SHOW TASKS IN etl;

-- Inspect execution history, duration, query IDs, and errors
SELECT * FROM TASK_HISTORY(TASK_NAME => 'task_merge_silver', RESULT_LIMIT => 10);

-- Update schedule or SQL body (MODIFY AS suspends the task; run RESUME afterward)
ALTER TASK etl.task_load_bronze SET SCHEDULE = 1 MINUTE;
ALTER TASK etl.task_load_bronze SUSPEND;
```

- Always database-qualify the stream inside `STREAM_STATUS('db.stream')`.
- On Databend Cloud, you can also build visual multi-step DAGs and failure alerts with [Task Flow](/guides/cloud/resources/task-flow).
