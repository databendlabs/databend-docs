---
title: Data Pipelines (ETL)
---

Build transactional **Bronze → Silver → Gold** incremental pipelines directly inside Databend without external orchestrators: capture row-level changes with **Streams**, schedule or chain conditional SQL DAGs with **Tasks**, and materialize multi-table reporting results with **Dynamic Tables**.

```mermaid
flowchart LR
  B["Bronze Tables\n(Raw Landing)"] -->|"Stream (Row Delta)"| T["Task / DAG\n(MERGE & Transform)"]
  T --> SV["Silver Tables\n(Cleaned & Deduplicated)"]
  SV -->|"Dynamic Table / MV"| G["Gold Serving\n(SQL Analytics + Hybrid Search)"]
```

## Choose the Right Primitive

| Guide / Primitive | Refresh Mode | Multi-Table Joins & `MERGE` | Best For |
|-------------------|--------------|-----------------------------|----------|
| [**Streams**](./01-streams.md) | Transactional row-delta cursor (`WITH CONSUME` or DML) | Yes (including multi-stream `JOIN`) | Capturing `INSERT` / `UPDATE` / `DELETE` changes without duplicating storage |
| [**Tasks**](./02-tasks.md) | Interval, CRON, `AFTER parent_task`, or `WHEN STREAM_STATUS(...)` | Full SQL (`MERGE`, `INSERT`, procedures) | Automating Bronze → Silver deduplication, upserts, and AI embedding pipelines |
| [**Dynamic Tables**](./03-dynamic-tables.md) | Explicit `REFRESH DYNAMIC TABLE` (atomic full rebuild) | Yes | Serving precomputed multi-table joins and aggregations |
| [**SQL Scripting & Variables**](./04-sql-scripting.md) | Runs when called: `EXECUTE IMMEDIATE`, `CALL PROCEDURE`, or a task | Full SQL with variables, `IF`, loops, and dynamic SQL | Parameterized queries, scheduled data checks, and reusable stored procedures |
| [**Materialized Views**](/sql/sql-commands/ddl/view/materialized-view) | Automatic incremental maintenance on write | Single base table | Real-time single-table pre-aggregations |
| [**dbt-databend**](/integrations/data-ingestion/dbt) | `dbt run` / CI | Modular SQL DAGs & data tests | Git-managed analytics engineering projects |
