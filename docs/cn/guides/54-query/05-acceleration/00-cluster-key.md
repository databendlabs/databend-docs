---
title: 聚簇键（Cluster Key）
sidebar_label: 聚簇键
sidebar_position: 1
---

聚簇键（`Cluster Key`）按高频过滤列对 Parquet 数据块进行物理排序归并，使范围查询、等值点查和有序扫描只需从对象存储读取命中的少量数据块。

## 适用场景

- **大事实表或事件表上的高选择性过滤**：加速经常按 `tenant_id`、`customer_id`、`region`、`status` 或日期时间列（`=`、`IN`、`BETWEEN`）过滤的分析查询。
- **多维组合过滤查询**：查询包含固定前导过滤列时使用线性聚簇（如 `CLUSTER BY (tenant_id, event_time)`）；查询在 2–3 个数值或日期维度上按任意组合过滤时使用 `CLUSTER BY HILBERT(col1, col2)`。
- **配合表分区做二级细粒度裁剪**：外层用[`表分区`](partition-by.md)按天/按月隔离周期，分区内用 `CLUSTER BY` 按租户或业务键排序，兼顾时间窗口隔离与块级点查速度。

## 快速上手

```sql
-- 1. 建表时定义聚簇键（COPY INTO / REPLACE INTO 批量导入时会自动按聚簇键排序）
CREATE TABLE orders (
  order_id   BIGINT,
  order_date DATE,
  region     VARCHAR,
  amount     DECIMAL(18, 2)
) CLUSTER BY (region, order_date);

-- 或为已有表添加 / 更新聚簇键
ALTER TABLE orders CLUSTER BY (region, order_date);

-- 2. 在线重整存量或小批量增量写入的数据块
OPTIMIZE TABLE orders RECLUSTER;

-- 3. 通过 EXPLAIN 查看块级裁剪效果（`blocks: <range pruning: 总块数 to 扫描块数>`）
EXPLAIN
SELECT sum(amount)
FROM orders
WHERE region = 'us-west' AND order_date >= '2026-01-01';
```

## 聚簇键设计与日常维护

| 策略 | 语法示例 | 适用查询形态 |
|------|----------|--------------|
| **线性聚簇（默认）** | `CLUSTER BY (region, order_date)` | 查询通常带有前导列 `region`，并可选叠加 `order_date` 范围过滤 |
| **Hilbert 曲线聚簇** | `CLUSTER BY HILBERT(lat_int, lon_int)` | 查询在 2–3 个数值/日期列上按任意子集做组合过滤 |

- **选列建议**：优先选择中高基数过滤列（日期截断表达式、租户 ID、`区域 + 时间`）。块级 Zone Map 统计字符串前 8 字节，若字符串带有较长公共前缀，可对区分度高的 `substring(...)` 或提取列聚簇。聚簇表达式须为确定性内置表达式，详见[持久化表达式限制](/sql/sql-commands/ddl/table/ddl-create-table#persisted-expression-restrictions)。
- **状态查看与分批维护**：通过 [`clustering_information`](/sql/sql-functions/system-functions/clustering_information) 查看重叠度（线性聚簇键 `average_depth < 2` 代表聚簇度良好），大表可配合 `WHERE` 与 `LIMIT` 优先维护近期热数据：

```sql
SELECT * FROM clustering_information('default', 'orders');
OPTIMIZE TABLE orders RECLUSTER WHERE order_date >= '2026-01-01' LIMIT 500;
```

## 相关命令

| 命令 | 用途 |
|------|------|
| [`CREATE TABLE ... CLUSTER BY`](/sql/sql-commands/ddl/clusterkey/dml-set-cluster-key) | 建表时定义线性或 `HILBERT` 聚簇键 |
| [`ALTER TABLE ... CLUSTER BY`](/sql/sql-commands/ddl/clusterkey/dml-alter-cluster-key) | 为已有表添加或修改聚簇键 |
| [`OPTIMIZE TABLE ... RECLUSTER`](/sql/sql-commands/maintenance/optimize-table#recluster-syntax) | 在线重整重叠数据块（支持 `FINAL`、`WHERE` 与 `LIMIT`） |
| [`ALTER TABLE ... DROP CLUSTER KEY`](/sql/sql-commands/ddl/clusterkey/dml-drop-cluster-key) | 移除聚簇键定义 |
