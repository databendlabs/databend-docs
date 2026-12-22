---
title: CREATE TABLE ... CLONE
sidebar_label: CREATE TABLE ... CLONE
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.953"/>

基于源表零拷贝创建一个独立新表。克隆表在创建时共享源表的不可变数据文件，仅涉及元数据操作，在任一表写入新数据前不占用额外存储。

适合 **数据变更安全验证（含 AI Agent 工作流）**、**同库演练与 `SWAP WITH` 原子切换**、**结构/性能实验** 以及 **非破坏性数据恢复**。

:::caution[实验性功能：默认关闭]
请确保所有 query、Meta 和维护节点均升级至 `v1.2.953` 及以上版本后，再开启 `enable_experimental_clone_table = 1`。混合版本部署无法保证数据安全。后续关闭该参数不会影响已有克隆表或克隆感知垃圾回收。
:::

## 语法

```sql
SET enable_experimental_clone_table = 1; -- 全节点升级后也可使用 SET GLOBAL 全局启用

CREATE [ OR REPLACE ] TABLE [ IF NOT EXISTS ] [ <database>. ]<target>
CLONE [ <database>. ]<source>
[ AT (
    SNAPSHOT => <snapshot_id_expr>
  | TIMESTAMP => <timestamp_expr>
  | OFFSET => <offset_seconds_expr>
  | TAG => <tag_name>
) ];
```

- `OR REPLACE` 与 `IF NOT EXISTS` 不能同时使用。
- 省略 `AT` 时克隆当前状态。不支持 `STREAM` 和 `BEFORE`。
- `OFFSET` 为相对绑定时间的 `0` 或负数秒数（例如 `-3600` 表示 1 小时前）；`TAG` 需传入标识符，而非字符串字面量。

## 示例

### 1. 隔离沙箱（不破坏原数据的变更验证）

```sql
SET enable_experimental_clone_table = 1;

-- 克隆到独立沙箱库（零数据拷贝）
CREATE DATABASE IF NOT EXISTS sandbox;
CREATE OR REPLACE TABLE sandbox.orders CLONE prod.orders;

-- 仅在克隆表上执行修改并验证
UPDATE sandbox.orders SET status = 'cancelled' WHERE order_id = 101;
SELECT count(*) FROM sandbox.orders WHERE status = 'cancelled';

-- 重置克隆表继续测试，或完成后清理
CREATE OR REPLACE TABLE sandbox.orders CLONE prod.orders;
-- DROP DATABASE sandbox;
```

### 2. 同库演练与原子切换（`SWAP WITH`）

```sql
USE prod;

CREATE OR REPLACE TABLE orders_staging CLONE orders;
DELETE FROM orders_staging WHERE status = 'pending';

-- 校验无误后原子切换上线（再次交换即可回滚）
ALTER TABLE orders SWAP WITH orders_staging;
DROP TABLE orders_staging;
```

要求两张表在同一数据库且同属当前角色。交换表会使引用任一表的物化视图失效。详见[交换表](90-alter-table.md#交换表)。

### 3. 非破坏性历史恢复（`AT`）

```sql
-- 克隆 1 小时前的状态，不直接原地回滚在线表
CREATE OR REPLACE TABLE sandbox.orders_1h_ago
CLONE prod.orders AT (OFFSET => -3600);

-- 或按 fuse_snapshot('prod', 'orders') 返回的快照 ID 克隆
CREATE OR REPLACE TABLE sandbox.orders_snapshot
CLONE prod.orders AT (SNAPSHOT => '<snapshot_id>');

-- 恢复前先核对 prod.orders 中缺失的数据
SELECT h.*
FROM sandbox.orders_1h_ago h
WHERE NOT EXISTS (SELECT 1 FROM prod.orders p WHERE p.order_id = h.order_id);
```

## 继承项与独立项

| 项目 | 行为 |
|------|------|
| 数据文件 | 创建时共享（零拷贝）；后续写入各自落到独立存储前缀 |
| 结构与选项 | 继承列（含计算列）、聚簇键、分区键、索引、约束、TTL 及 `TRANSIENT` |
| 安全策略 | 继承脱敏与行访问策略并独立生效；拒绝旧式基于名称的安全策略 |
| 所有权与授权 | 归调用者所有；**不**复制源表授权 |
| 物化视图 | **不**复制；源表物化视图不追踪克隆表 |
| 历史与生命周期 | 以新根快照开始；删除源表不影响已有克隆表 |

## 限制

- **权限**：需要目标数据库的 `CREATE` 权限和源表的 `SELECT` 权限。
- **范围与源表**：同一租户和 Catalog（默认 Catalog 内支持跨库）。仅支持托管 Fuse 表（含空表、克隆表的再克隆、托管瞬态表），不支持外部表、挂载表、只读表和临时表。
- **子句与存储**：不能指定列定义、`ENGINE`、`LOCATION`、`PARTITION BY`、`CLUSTER BY`、表选项、`PROPERTIES`、`TTL`、`AS SELECT`、`TRANSIENT` 或 `TEMPORARY`。复用源表的托管存储。
- **历史 `AT` 克隆**：使用所选快照的结构、聚簇与数据；当前约束和安全策略必须与之兼容。缺失、已过期或低于 LVT 边界的时间点会直接报错，不会生成空表。

<DetailsWrap>

<details>
<summary>保留策略、LVT 与垃圾回收细节</summary>

克隆感知的 `VACUUM`、清除操作和已删除表清理会保护仍被克隆表引用的共享文件。请勿直接在对象存储中删除共享对象。

- **LVT 边界**：历史 `CLONE` 和 [FLASHBACK TABLE](70-flashback-table.md) 对克隆组内所有成员（含源表）均受最低可见时间（LVT）边界约束。即使带标签的数据仍可读取，[快照标签](../21-table-versioning/01-create-snapshot-tag.md)也不能绕过 LVT。
- **并发零保留期 `VACUUM`**：加入克隆组后，源表写入会启用 LVT 边界保护；并发执行零保留期 `VACUUM` 可能导致长时间写入因 `TableSnapshotExpired` 失败。
- **已删除祖先表存储**：只要后代克隆绑定仍存在，已删除表清理就会保守地保留已删除祖先表的整个目录；即使后代不再引用这些文件，空间也可能暂不回收。

</details>

</DetailsWrap>

另请参阅：[VACUUM TABLE](../../50-administration-cmds/09-vacuum-table.md) · [FLASHBACK TABLE](70-flashback-table.md) · [交换表](90-alter-table.md#交换表) · [FUSE_SNAPSHOT](../../../20-sql-functions/16-system-functions/fuse_snapshot.md) · [AT 子句](../../20-query-syntax/03-query-at.md)
