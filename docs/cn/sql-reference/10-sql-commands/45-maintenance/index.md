---
title: 维护命令
---

Databend 将日常物理存储维护收敛为两个核心命令：

| 命令 | 使用场景 |
|------|----------|
| **[VACUUM ALL](02-vacuum-all.md)** | 一条命令回收全租户已过保留期的历史快照、已删除库表与临时落盘文件。 |
| **[OPTIMIZE TABLE](01-optimize-table.md)** | 一条命令在线合并小数据块、按聚簇键重聚簇、清理 TTL 过期行，并单遍刷新索引与计算列。 |

关于生产环境推荐用法与定时调度配置，请参见[存储维护](/guides/data-management/maintenance)。
