---
title: SYSTEM$FUSE_AMEND
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.609"/>

Recovers table data from S3-compatible object storage.

## Syntax

```sql
CALL SYSTEM$FUSE_AMEND('<database_name>', '<table_name>');
```

## Examples

```sql
CALL SYSTEM$FUSE_AMEND('default', 'mytable');
```

This function is designed for emergency snapshot repair using S3-compatible object storage versioning. For standard snapshot recovery and restoring dropped tables, see [Time Travel](/guides/data-management/time-travel).