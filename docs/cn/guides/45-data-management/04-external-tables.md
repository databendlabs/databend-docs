---
title: 外部表（External Table）
sidebar_label: 外部表
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.955"/>

普通 Fuse 表默认使用 Databend 托管存储。若希望将可读写 Fuse 表直接存放在你自有的 S3 存储桶中（例如自定义生命周期策略，或用于[跨租户数据共享](./05-data-sharing.md)），可创建**外部表**。

> 外部 Fuse 表会在自有存储桶中自行管理 Parquet 数据块与快照，并非直接查询桶中已有的任意散落文件。如需查询或导入桶内既有文件，请使用 [Stage 与 `COPY INTO`](/guides/load-data/stages)。

## 1. 创建外部 Fuse 表

准备好具备[所需存储桶权限](/sql/sql-commands/ddl/table/ddl-create-table-external-location#bucket-permissions)的 [AWS IAM 角色](/guides/cloud/security/iam-role)（或访问密钥），创建 [`CONNECTION`](/sql/sql-commands/ddl/connection/create-connection)，并在建表或建库时绑定 `s3://` 路径：

```sql
CREATE CONNECTION my_s3
    STORAGE_TYPE = 's3'
    ROLE_ARN = '<your-role-arn>';

-- 方式 A：在单张表上指定外部桶路径
CREATE DATABASE external_analytics;
CREATE TABLE external_analytics.events (id INT, event_time TIMESTAMP)
    's3://mybucket/events/'
    CONNECTION = (CONNECTION_NAME = 'my_s3');

-- 方式 B：在数据库级别统一配置新建表的默认外部路径与存储类别
CREATE DATABASE external_logs OPTIONS (
    DEFAULT_STORAGE_CONNECTION = 'my_s3',
    DEFAULT_STORAGE_PATH = 's3://mybucket/logs/',
    DEFAULT_S3_STORAGE_CLASS = 'intelligent_tiering'
);
CREATE TABLE external_logs.app_events (id INT);
```

## 2. 选择 S3 存储类别 {/* #s3-storage-class */}

为非临时外部 S3 Fuse 表的新写入对象指定存储类别（不区分大小写）：

| 取值 | 适用场景 |
|------|----------|
| `standard` | 高频访问的热数据与实时分析表 |
| `intelligent_tiering` | 访问冷热规律随时间变化的表（使用前请确认 [AWS Intelligent-Tiering 计费规则](https://aws.amazon.com/s3/storage-classes/intelligent-tiering/)） |

```sql
-- 建表时指定存储类别
CREATE TABLE external_analytics.archive_events (id INT)
    's3://mybucket/archive_events/'
    CONNECTION = (CONNECTION_NAME = 'my_s3')
    S3_STORAGE_CLASS = 'intelligent_tiering';

-- 修改或清除已有表的存储类别（仅影响后续新写入对象）
ALTER TABLE external_analytics.events SET OPTIONS (S3_STORAGE_CLASS = 'intelligent_tiering');
ALTER TABLE external_analytics.events SET OPTIONS (S3_STORAGE_CLASS = 'standard');
ALTER TABLE external_analytics.events UNSET OPTIONS (S3_STORAGE_CLASS);

-- 或设置库级默认值（对后续新建外部表生效）
ALTER DATABASE external_analytics SET OPTIONS (DEFAULT_S3_STORAGE_CLASS = 'intelligent_tiering');

-- 查看表当前保存的选项
SET hide_options_in_show_create_table = 0;
SHOW CREATE TABLE external_analytics.events;
```

### 规则与限制

- **仅影响后续写入**：修改 `S3_STORAGE_CLASS` 不会迁移或删除已有 S3 对象。`UNSET OPTIONS (S3_STORAGE_CLASS)` 仅移除表级配置，不会重新套用 `DEFAULT_S3_STORAGE_CLASS`（如需强制使用标准存储请显式设为 `'standard'`）。
- **库级默认前提**：单独设置 `DEFAULT_S3_STORAGE_CLASS` 不会将普通表变为外部表，表必须显式指定外部路径或从数据库继承 `DEFAULT_STORAGE_PATH` + `DEFAULT_STORAGE_CONNECTION`。
- **支持范围**：仅支持非临时外部 S3 Fuse 表；内部表、临时表、物化视图与动态表均不支持 `S3_STORAGE_CLASS`。若桶策略按存储类别限制了 `s3:PutObject`，请放行所选类别。
