---
title: VACUUM VIRTUAL COLUMN
---

Removes obsolete virtual column files for a table.

:::note
- Requires the virtual column enterprise feature.
- [`VACUUM TABLE`](09-vacuum-table.md), [`VACUUM TABLES`](09-vacuum-tables.md), and [`VACUUM ALL`](09-vacuum-all.md) automatically clean unreferenced virtual column files alongside table snapshots, so standard maintenance does not require running `VACUUM VIRTUAL COLUMN` separately.
:::

## Syntax

```sql
VACUUM VIRTUAL COLUMN FROM [ <catalog_name>. ][ <database_name>. ]<table_name>
```

## Output

Returns the number of removed files.
