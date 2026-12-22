---
title: VACUUM VIRTUAL COLUMN
---

删除某张表过期的虚拟列文件。

:::note
- 此命令需要虚拟列企业版功能。
- [`VACUUM TABLE`](09-vacuum-table.md)、[`VACUUM TABLES`](09-vacuum-tables.md) 与 [`VACUUM ALL`](09-vacuum-all.md) 已自动随表快照一并清理未引用的 Virtual Column 文件，日常运维无需单独执行 `VACUUM VIRTUAL COLUMN`。
:::

## 语法

```sql
VACUUM VIRTUAL COLUMN FROM [ <catalog_name>. ][ <database_name>. ]<table_name>
```

## 输出

返回被删除文件的数量。
