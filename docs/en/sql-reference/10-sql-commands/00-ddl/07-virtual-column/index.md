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
| [VACUUM VIRTUAL COLUMN](../../50-administration-cmds/10-vacuum-virtual-column.md) | Removes obsolete virtual column sidecar files |

## Related Topics

- [Virtual Column Acceleration Guide](/guides/query/acceleration/virtual-column)
- [Stored Column Acceleration Guide](/guides/query/acceleration/stored-column)
