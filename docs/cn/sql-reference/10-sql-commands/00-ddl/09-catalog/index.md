---
title: Catalog
---
| 命令 | 描述 |
|---------|-------------|
| `CREATE CATALOG` | 创建外部 catalog（例如 `CREATE CATALOG [IF NOT EXISTS] <name> TYPE = <type> CONNECTION = (...)`） |
| `DROP CATALOG` | 删除已存在的 catalog（`DROP CATALOG [IF EXISTS] <name>`） |
| `USE CATALOG` | 将当前会话切换到指定 catalog（`USE CATALOG <name>`） |
| [SHOW CATALOGS](show-catalogs.md) | 列出 catalog |
| [SHOW CREATE CATALOG](show-create-catalog.md) | 显示 catalog 定义信息 |

有关 Iceberg catalog 的示例和连接参数，请参阅 [Iceberg Catalog](/sql/sql-reference/table-engines/iceberg#create-catalog)。
