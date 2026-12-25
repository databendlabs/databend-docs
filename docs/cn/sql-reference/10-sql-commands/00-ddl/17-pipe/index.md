---
title: Pipe
---

Databend 中导入管道相关的 SQL 命令。

:::note
Pipe DDL 命令目前仅在 Databend Cloud 中可用，私有化部署版本的 Databend 暂未实现。
:::

## 命令参考

| 命令 | 描述 |
|---------|-------------|
| [CREATE PIPE](create-pipe.md) | 创建基于 `COPY INTO` 的 pipe |
| `ALTER PIPE` | 修改 pipe 属性或触发刷新 |
| [DESCRIBE PIPE](describe-pipe.md) | 显示 pipe 属性 |
| [DROP PIPE](drop-pipe.md) | 删除 pipe |
