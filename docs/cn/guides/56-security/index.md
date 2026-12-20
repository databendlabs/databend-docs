---
title: 数据安全
sidebar_label: 数据安全
---

为业务用户与 AI 智能体提供多层次数据安全防护：细粒度 RBAC 访问控制、查询时动态数据脱敏、行级可见性隔离、客户端 IP 访问控制、密码安全策略、UDF 出站网络边界控制，以及全量 SQL 审计日志。

| 指南 | 说明 |
|------|------|
| [**访问控制**](./access-control/index.md) | 管理库、表与计算集群的权限、角色继承层级、二级角色及对象所有权 |
| [**动态数据脱敏**](./02-masking-policy.md) | 查询时按角色对敏感列做动态数据脱敏（克隆表自动继承策略） |
| [**行级访问控制**](./03-row-access-policy.md) | 在 SQL 查询与向量检索中按角色或租户动态过滤可见行 |
| [**网络访问控制**](./04-network-policy.md) | 按客户端 IPv4 CIDR 白名单与黑名单限制连接来源 |
| [**密码安全策略**](./05-password-policy.md) | 配置密码最小长度、复杂度、定期轮换与连续失败锁定规则 |
| [**UDF 出站网络控制**](./06-external-access-integration.md) | 通过 SQL 精确限定沙箱 Python UDF 与远程 UDF 允许访问的目标主机和端口 |
| [**SQL 审计日志**](./07-audit-trail.md) | 基于 `system_history` 审计历史 SQL、列级访问明细（`access_history`）、登录记录与算子执行耗时（`profile_history`） |
