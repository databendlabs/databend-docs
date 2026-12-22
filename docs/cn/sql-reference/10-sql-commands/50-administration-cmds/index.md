---
title: 管理命令
---

本页面提供 Databend 中系统管理命令的参考信息。

## 系统监控

| 命令 | 说明 |
|---------|-------------|
| **[SHOW PROCESSLIST](07-show-processlist.md)** | 显示活动查询和连接 |
| **[SHOW METRICS](08-show-metrics.md)** | 查看系统性能指标 |
| **[KILL](01-kill.md)** | 终止正在运行的查询或连接 |
| **[RUST BACKTRACE](rust-backtrace.md)** | 调试 Rust 堆栈跟踪 |

## 访问控制

| 命令 | 说明 |
|---------|-------------|
| **[FLUSH PRIVILEGES](flush-privileges.md)** | 让每个查询节点立即重新加载角色与权限缓存 |

## 配置管理

| 命令 | 说明 |
|---------|-------------|
| **[SET](02-set-global.md)** | 设置全局配置参数 |
| **[UNSET](02-unset.md)** | 移除配置设置 |
| **[SET VARIABLE](03-set-var.md)** | 管理用户定义变量 |
| **[SHOW SETTINGS](03-show-settings.md)** | 显示当前系统设置 |

## 函数管理

| 命令 | 说明 |
|---------|-------------|
| **[SHOW FUNCTIONS](04-show-functions.md)** | 列出内置函数 |
| **[SHOW USER FUNCTIONS](05-show-user-functions.md)** | 列出用户定义函数 |
| **[SHOW TABLE FUNCTIONS](06-show-table-functions.md)** | 列出表值函数（Table-Valued Function） |

## 元数据与维护

| 命令 | 说明 |
|---------|-------------|
| **[SHOW INDEXES](show-indexes.md)** | 显示表索引（Index） |

有关表物理布局合并、重聚簇与对象存储空间回收（`OPTIMIZE TABLE` 与 `VACUUM`），请参见[维护命令](../45-maintenance/index.md)。

## 动态执行

| 命令 | 说明 |
|---------|-------------|
| **[EXECUTE IMMEDIATE](execute-immediate.md)** | 执行动态构造的 SQL 语句 |
