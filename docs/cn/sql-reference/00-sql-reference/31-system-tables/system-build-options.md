---
title: system.build_options
---

此系统表展示当前 Databend 版本的构建选项。

- `category`：选项类别（例如 `cargo_features` 或 `target_features`）。
- `name`：构建选项名称。
- `value`：构建选项的值。

```sql
SELECT * FROM system.build_options LIMIT 4;
+-----------------+---------+-------+
| category        | name    | value |
+-----------------+---------+-------+
| cargo_features  | default | true  |
| target_features | fxsr    | true  |
| target_features | sse     | true  |
| target_features | sse2    | true  |
+-----------------+---------+-------+
```