---
title: Virtual Column
---
import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

Virtual columns automatically extract frequently queried `VARIANT` JSON paths into columnar storage, accelerating semi-structured queries without schema changes.

## Virtual Column Management

| Command | Description |
|---------|-------------|
| [REFRESH VIRTUAL COLUMN](refresh-virtual-column.md) | Backfills virtual columns on historical data |
| [SHOW VIRTUAL COLUMNS](show-virtual-columns.md) | Lists virtual columns extracted on a table |
| [VACUUM VIRTUAL COLUMN](../../45-maintenance/02-vacuum-all.md) | Reclaims unused virtual column storage on a table |
| [VACUUM ALL](../../45-maintenance/02-vacuum-all.md) | Reclaims expired snapshots and unused storage across the tenant |

## Related Topics

- [Virtual Column Acceleration Guide](/guides/query/acceleration/virtual-column)
- [Stored Column Acceleration Guide](/guides/query/acceleration/stored-column)
