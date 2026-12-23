---
title: 虚拟列（Virtual Column）
---
import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

虚拟列会自动提取 `VARIANT` 半结构化列中的高频 JSON 路径并按列存储，无需修改表结构即可加速半结构化查询。

## 虚拟列管理

| 命令 | 描述 |
|------|------|
| [REFRESH VIRTUAL COLUMN](refresh-virtual-column.md) | 为历史数据增量补建虚拟列 |
| [SHOW VIRTUAL COLUMNS](show-virtual-columns.md) | 查看表上已提取的虚拟列信息 |
| [VACUUM VIRTUAL COLUMN](../../45-maintenance/02-vacuum-all.md) | 回收指定表上不再使用的虚拟列空间 |
| [VACUUM ALL](../../45-maintenance/02-vacuum-all.md) | 一键回收全租户过期快照与未使用的存储空间 |

## 相关主题

- [虚拟列查询加速指南](/guides/query/acceleration/virtual-column)
- [存储计算列查询加速指南](/guides/query/acceleration/stored-column)
