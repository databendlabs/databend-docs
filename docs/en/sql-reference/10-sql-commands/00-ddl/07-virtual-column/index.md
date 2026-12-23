---
title: Virtual Column
---
import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

Virtual columns automatically extract frequently accessed `VARIANT` JSON paths into columnar sidecar files (`_vb_v2`) to accelerate semi-structured queries without manual schema changes.

## Virtual Column Management

| Command | Description |
|---------|-------------|
| [REFRESH VIRTUAL COLUMN](refresh-virtual-column.md) | Incrementally builds virtual column sidecars on historical blocks |
| [SHOW VIRTUAL COLUMNS](show-virtual-columns.md) | Lists virtual columns created for a table |
| [VACUUM VIRTUAL COLUMN](../../45-maintenance/02-vacuum-all.md) | Detaches `_vb_v2` sidecars in metadata when `enable_virtual_column = false` and purges expired unreferenced virtual column files |
| [VACUUM ALL](../../45-maintenance/02-vacuum-all.md) | Reclaims expired snapshots and unreferenced virtual column sidecar files across the tenant |

## Related Topics

- [Virtual Column Acceleration Guide](/guides/query/acceleration/virtual-column)
- [Stored Column Acceleration Guide](/guides/query/acceleration/stored-column)
