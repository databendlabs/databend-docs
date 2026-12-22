---
title: 数据管理
sidebar_label: 数据管理
---

在对象存储上高效管理 Fuse 表与数据生命周期：秒级创建零拷贝克隆表、查询历史快照与恢复误操作、使用 `VACUUM` 释放过期存储、在自有 S3 桶上创建外部表、跨租户零拷贝共享数据，以及追踪列级血缘。

| 指南 | 说明 |
|------|------|
| [**零拷贝克隆**](./01-zero-copy-clone.md) | `<1s` 零拷贝克隆生产表或历史快照（`CLONE`），隔离验证变更后通过 `SWAP WITH` 原子切换上线 |
| [**历史快照与恢复**](./02-time-travel.md) | 利用 Time Travel 查询历史数据（`SELECT ... AT`）、原地闪回表数据或结构（`FLASHBACK TO`），以及恢复误删库表（`UNDROP`） |
| [**存储维护**](./03-maintenance.md) | 一条命令回收过期对象存储空间（`VACUUM ALL`），并按需合并碎片或重聚簇（`OPTIMIZE TABLE`） |
| [**外部表**](./04-external-tables.md) | 将可读写 Fuse 表直接存放在自有 S3 存储桶中，并按需配置 `S3_STORAGE_CLASS` 分层存储 |
| [**数据共享**](./05-data-sharing.md) | 通过 `SHARE` 跨租户授予实时只读表权限（无需复制底层文件，也不暴露存储密钥） |
| [**数据血缘**](./06-data-lineage.md) | 使用 `GET_LINEAGE` 追踪表、视图、Stage 与衍生列之间的上下游依赖关系 |
