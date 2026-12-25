---
title: system.clusters
---

Contains information about cluster nodes.

:::note 
You can disable access to `clusters` table using the configuration option `disable_system_table_load`.

For instance, users of DatabendCloud will not be able to see this table. 
:::

```sql
SELECT * FROM system.clusters;
+------------------------+---------+---------+------+------------------+
| name                   | cluster | host    | port | version          |
+------------------------+---------+---------+------+------------------+
| 2KTgGnTDuKHw3wu9CCVIf6 | default | 0.0.0.0 | 9093 | v1.2.957-nightly |
| bZTEWpQGLwRgcRyHre1xL3 | default | 0.0.0.0 | 9092 | v1.2.957-nightly |
| plhQlHvVfT0p1T5QdnvhC4 | default | 0.0.0.0 | 9091 | v1.2.957-nightly |
+------------------------+---------+---------+------+------------------+
```