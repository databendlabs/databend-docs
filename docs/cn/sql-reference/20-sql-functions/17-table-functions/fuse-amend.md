---
title: SYSTEM$FUSE_AMEND
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.609"/>

从 S3 兼容的对象存储中恢复表数据。

## 语法

```sql
CALL SYSTEM$FUSE_AMEND('<database_name>', '<table_name>');
```

## 示例

```sql
CALL SYSTEM$FUSE_AMEND('default', 'mytable');
```

此函数用于基于 S3 兼容对象存储版本控制的紧急快照修复场景。如需常规的快照恢复或还原已删除的表，请参阅[历史快照与恢复](/guides/data-management/time-travel)。