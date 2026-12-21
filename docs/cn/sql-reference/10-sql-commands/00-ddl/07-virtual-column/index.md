---
title: 虚拟列（Virtual Column）
---
import EEFeature from '@site/src/components/EEFeature';

<EEFeature featureName='VIRTUAL COLUMN'/>

虚拟列会自动将 `VARIANT` 半结构化列中高频访问的 JSON 路径提取为列式旁路文件（`_vb_v2`），无需修改表结构即可加速半结构化查询。

## 虚拟列管理

| 命令 | 描述 |
|------|------|
| [REFRESH VIRTUAL COLUMN](refresh-virtual-column.md) | 为历史数据块增量构建虚拟列旁路文件 |
| [SHOW VIRTUAL COLUMNS](show-virtual-columns.md) | 查看表上已生成的虚拟列信息 |
| [VACUUM VIRTUAL COLUMN](../../50-administration-cmds/10-vacuum-virtual-column.md) | 清理已废弃的虚拟列旁路文件 |

## 相关主题

- [虚拟列查询加速指南](/guides/query/acceleration/virtual-column)
- [存储计算列查询加速指南](/guides/query/acceleration/stored-column)
