---
title: system.build_options
---

This system table describes the build options of the current Databend release.

- `category`: The option category (for example, `cargo_features` or `target_features`).
- `name`: The build option name.
- `value`: The build option value.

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
