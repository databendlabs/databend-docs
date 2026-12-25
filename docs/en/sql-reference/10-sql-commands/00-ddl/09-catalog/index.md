---
title: Catalog
---
| Command | Description |
|---------|-------------|
| `CREATE CATALOG` | Creates an external catalog (for example, `CREATE CATALOG [IF NOT EXISTS] <name> TYPE = <type> CONNECTION = (...)`) |
| `DROP CATALOG` | Drops an existing catalog (`DROP CATALOG [IF EXISTS] <name>`) |
| `USE CATALOG` | Switches the current session to a specified catalog (`USE CATALOG <name>`) |
| [SHOW CATALOGS](show-catalogs.md) | Lists catalogs |
| [SHOW CREATE CATALOG](show-create-catalog.md) | Shows catalog definition information |

For Iceberg catalog examples and connection options, see [Iceberg Catalog](/sql/sql-reference/table-engines/iceberg#create-catalog).
