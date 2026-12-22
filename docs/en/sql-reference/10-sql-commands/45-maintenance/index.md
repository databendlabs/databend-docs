---
title: Maintenance Commands
---

Databend provides two commands for physical table optimization and storage reclamation:

| Command | When to Run |
|---------|-------------|
| **[VACUUM ALL](02-vacuum-all.md)** | Reclaim object-storage space from expired snapshots, dropped tables/databases, and temporary spill files in one command. |
| **[OPTIMIZE TABLE](01-optimize-table.md)** | Merge small blocks (`COMPACT`) or re-sort clustered tables (`RECLUSTER`) on demand when incremental writes fragment a hot table. |

For recommended production usage and scheduling, see [Maintenance](/guides/data-management/maintenance).
