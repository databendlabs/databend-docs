---
title: 数据共享（Data Sharing）
sidebar_label: 数据共享
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

<EEFeature featureName='Data Sharing'/>

数据共享（Data Sharing）允许跨租户授予指定 Fuse 表的实时只读 SQL 访问权限，无需复制底层存储文件。**提供方（Provider）** 创建 `SHARE` 并授予表权限；**消费方（Consumer）** 通过 `FROM SHARE` 挂载只读共享数据库。

## 前提条件 {/* #prerequisites */}

- Databend **v1.2.949** 及以上版本。
- **Databend Cloud**：提供方与消费方必须位于**同一地域（Region）**，且共享表必须存储在你自有对象存储桶的[外部表位置](/guides/data-management/external-tables#s3-storage-class)。
- **私有化部署**：提供方与消费方必须共用**同一套 Databend Meta 集群**、持有包含 `DataSharing` 特性的企业版许可证，且消费方 Query 节点具备访问该对象存储的网络连通性。
- **支持的对象**：仅支持 Fuse 表（每个 Share 对应一个数据库）。不支持视图、非 Fuse 引擎，以及绑定了脱敏策略或行访问策略的表。

## 提供方与消费方快速上手 {/* #quickstart */}

跨租户授权使用**租户 ID**（`SELECT CURRENT_TENANT_ID()`），而非 SQL 用户名或角色名。若租户 ID 含连字符或大写字母，请使用反引号包裹（如 `` `consumer-tenant` ``）。

### 1. 提供方（Provider）配置

```sql
-- 查询提供方租户 ID 并告知消费方
SELECT CURRENT_TENANT_ID();

-- 1. 创建对象存储连接（支持 S3、Azure Blob 或 GCS）
CREATE CONNECTION share_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-access-key-id>'
    SECRET_ACCESS_KEY = '<your-secret-access-key>';

-- 2. 创建或准备由 share_conn 可读取的外部位置 Fuse 表
CREATE DATABASE orders_db;
CREATE TABLE orders_db.orders (id INT, region STRING, amount INT)
    's3://<your-bucket>/orders_db/'
    CONNECTION = (CONNECTION_NAME = 'share_conn');
INSERT INTO orders_db.orders VALUES (1, 'apac', 100), (2, 'emea', 200);

-- 3. 创建 Share，授予库级 USAGE 与表级 SELECT，并添加消费方租户 ID
CREATE SHARE sales_share CONNECTION = share_conn COMMENT = 'Shared order data';
GRANT USAGE ON DATABASE orders_db TO SHARE sales_share;
GRANT SELECT ON TABLE orders_db.orders TO SHARE sales_share;
ALTER SHARE sales_share ADD ACCOUNTS = consumer_acct;

-- 4. 校验出站（OUTBOUND）共享配置
DESCRIBE SHARE sales_share;
SHOW SHARES LIKE 'sales_share';
```

### 2. 消费方（Consumer）配置

```sql
-- 先查询消费方租户 ID 并发送给提供方授权
SELECT CURRENT_TENANT_ID();

-- 查看入站（INBOUND）Share 并挂载只读共享数据库
SHOW SHARES;
DESCRIBE SHARE provider_acct.sales_share;

CREATE DATABASE shared_orders FROM SHARE provider_acct.sales_share;
SELECT id, region, amount FROM shared_orders.orders ORDER BY id;
```

## 访问控制 {/* #access-control */}

| 操作 | 所需权限 |
|------|----------|
| `CREATE SHARE`、`ALTER SHARE`、`DROP SHARE` | 全局 `GRANT` 权限 |
| `GRANT USAGE ON DATABASE ... TO SHARE` | 全局 `GRANT` 权限 + 提供方数据库的 `USAGE` 权限 |
| `GRANT SELECT ON TABLE ... TO SHARE` | 全局 `GRANT` 权限 + 提供方表的 `SELECT` 权限 |
| `REVOKE ... FROM SHARE` | 全局 `GRANT` 权限（若对象仍存在，还需该对象的 `USAGE` 或 `SELECT`） |
| `SHOW SHARES`、`DESCRIBE SHARE` | 仅展示当前租户拥有或获授权访问的 Share |
| `CREATE DATABASE ... FROM SHARE` | 已获授权消费方租户内的全局 `CREATE DATABASE` 权限 |

## 存储与连接 {/* #storage-and-connections */}

向 Share 授予表权限时，Databend 仅记录表的存储路径，不记录凭证。消费方查询时，Databend 动态使用 Share 当前绑定的 `CONNECTION` 读取数据，消费方无法获取底层存储密钥。

- Share 连接的存储类型必须与共享表一致（`s3`、`azblob` 或 `gcs`），且具备读取该存储桶的权限。
- 生产环境中，建议为 Share 单独绑定**只读**存储连接。

### 轮换存储凭证 {/* #change-the-connection */}

请**不要**用 `CREATE OR REPLACE SHARE` 轮换密钥（会生成全新 Share ID 并导致已有消费方数据库失效）。请先创建新连接，再通过 `ALTER SHARE` 原地切换：

```sql
CREATE CONNECTION replacement_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<new-access-key-id>'
    SECRET_ACCESS_KEY = '<new-secret-access-key>';

ALTER SHARE sales_share SET CONNECTION = replacement_conn;
```

## 账号、权限与生命周期管理 {/* #manage-shares */}

```sql
-- 增量添加、移除或全量替换消费方租户列表
ALTER SHARE sales_share ADD ACCOUNTS = acct_a, acct_b;
ALTER SHARE sales_share REMOVE ACCOUNTS = acct_a;
ALTER SHARE sales_share SET ACCOUNTS = acct_b; -- 注意：替换完整列表

-- 撤销单表访问，或撤销数据库 USAGE（会同时移除所有表级授权）
REVOKE SELECT ON TABLE orders_db.orders FROM SHARE sales_share;
REVOKE USAGE ON DATABASE orders_db FROM SHARE sales_share;

-- 删除 Share（不影响提供方源数据，消费方读取随即失效）
DROP SHARE sales_share;
```

- **重建对象恢复**：删除并重建同名表、数据库或 Share 会产生新的内部对象 ID。若重建了表，需重新执行 `GRANT SELECT`；若重建了提供方数据库或 Share，消费方需执行 `DROP DATABASE shared_orders` 后重新 `CREATE DATABASE ... FROM SHARE`。

## 共享表上的 Stream {/* #streams-on-shared-tables */}

消费方可在**本地数据库**中针对共享表创建 `STREAM`，以增量消费提供方新增数据：

```sql
-- 1. 提供方在源表开启变更追踪
ALTER TABLE orders_db.orders SET OPTIONS(change_tracking = true);

-- 2. 消费方在本地数据库中创建 Stream 与目标表
CREATE DATABASE local_analytics;
CREATE STREAM local_analytics.order_changes ON TABLE shared_orders.orders;
CREATE TABLE local_analytics.order_sink (id INT, region STRING, amount INT);

-- 3. 消费增量变更（成功执行 INSERT 后推进该 Stream 位点）
INSERT INTO local_analytics.order_sink
SELECT id, region, amount FROM local_analytics.order_changes;
```

若提供方删除了源表、暂停过 `change_tracking`，或消费方删除了共享数据库，需重建 Stream。

- **仅限当前最新快照**：消费方仅可查询共享表的当前快照（不支持对共享表执行 `AT (...)` 历史快照查询，也不支持指定历史时间点创建 Stream）。如需共享历史时间点数据，提供方可通过 `CREATE TABLE ... CLONE ... AT (...)` 克隆历史表后再将该表授权给 Share。

## Share 与 ATTACH TABLE 对比

| 机制 | 工作方式 | 访问控制边界 |
|------|----------|--------------|
| **`SHARE`**（[SQL 参考](/sql/sql-commands/ddl/share)） | 提供方创建 `SHARE` 并授权表；消费方执行 `CREATE DATABASE ... FROM SHARE` | 由 Databend Meta 按租户与表精细管控，不向消费方暴露存储凭证 |
| **`ATTACH TABLE`**（[架构原理](/developer/architecture/how-databend-share-data-works)） | 消费方直接基于对象存储 URI 挂载 Fuse 表 | 完全取决于对象存储桶 IAM/密钥权限，不经过 Share 授权体系 |
