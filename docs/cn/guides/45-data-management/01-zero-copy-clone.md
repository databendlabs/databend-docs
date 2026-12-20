---
title: 零拷贝克隆（Zero-Copy Clone）
sidebar_label: 零拷贝克隆
---

[`CREATE TABLE ... CLONE`](/sql/sql-commands/ddl/table/ddl-clone-table) 通过直接引用源表不可变的 Parquet 数据块元数据，在 **1 秒内**创建一张独立可读写的 Fuse 表副本——克隆瞬间**不复制任何底层文件**，仅在后续发生数据变更时按写时复制（Copy-on-Write）写入增量块。

## 1. 隔离验证与原子切换流程

利用 `CLONE` 将 AI Agent 数据订正、批量回填或表结构变更隔离在沙箱副本中验证，确认无误后通过 [`ALTER TABLE ... SWAP WITH`](/sql/sql-commands/ddl/table/alter-table) 原子交换上线：

```sql
-- 1. 秒级派生生产表沙箱副本（耗时与表数据量无关）
CREATE TABLE orders_sandbox CLONE orders;

-- 2. 在隔离副本上执行变更并核验指标
DELETE FROM orders_sandbox WHERE status = 'duplicate';
UPDATE orders_sandbox SET amount = amount * 0.9 WHERE promo_code = 'VIP10';
SELECT COUNT(*), SUM(amount) FROM orders_sandbox;

-- 3. 校验通过后原子交换指针上线（若需放弃，直接 DROP TABLE orders_sandbox 即可）
ALTER TABLE orders SWAP WITH orders_sandbox;
DROP TABLE orders_sandbox;
```

## 2. 克隆历史时间点快照（`AT`）

结合 Time Travel 子句（`OFFSET`、`TIMESTAMP`、`SNAPSHOT` 或 `TAG`），可在不影响线上实时写入的前提下派生故障发生前的历史状态表：

```sql
-- 克隆 10 分钟前的表状态
CREATE TABLE orders_before_deploy CLONE orders AT (OFFSET => -600);

-- 或按 fuse_snapshot('db', 'orders') 查出的快照 ID 精确克隆
CREATE TABLE orders_audit CLONE orders
  AT (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');
```

## 3. 安全策略继承与写时复制特性

- **写时复制（Copy-on-Write）完全隔离**：克隆完成后，源表与克隆表各自的 `INSERT`、`UPDATE`、`DELETE` 或 `ALTER` 均独立生成新数据块，互不影响。
- **自动继承安全护栏**：源表绑定的[动态列脱敏策略](/guides/security/masking-policy)与[行级访问策略](/guides/security/row-access-policy)会自动继承到克隆表上，确保测试与 Agent 沙箱同样受权限约束。
