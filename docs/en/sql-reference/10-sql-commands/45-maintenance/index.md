---
title: Maintenance Commands
---

Databend provides two commands for physical table optimization and storage reclamation:

| Command | When to Run |
|---------|-------------|
| **[VACUUM ALL](02-vacuum-all.md)** | Reclaim object-storage space from expired snapshots, dropped tables/databases, and temporary spill files in one command. |
| **[OPTIMIZE TABLE](01-optimize-table.md)** | Compact small blocks, re-cluster by cluster key, drop TTL-expired rows, and refresh indexes/computed columns online in one command. |

For recommended production usage and scheduling, see [Maintenance](/guides/data-management/maintenance).
