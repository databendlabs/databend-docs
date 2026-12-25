---
title: 网络访问控制（Network Policy）
sidebar_label: 网络访问控制
---

**网络策略（Network Policy）** 用于限制允许连接 Databend 的客户端 IPv4 地址或 CIDR 网段（若同一 IP 同时命中白名单与黑名单，以 `BLOCKED_IP_LIST` 拒绝优先）。

## 创建并绑定网络策略

```sql
-- 1. 创建 IP 访问策略（请务必包含当前管理员自身 IP）
CREATE NETWORK POLICY office_and_agent_ips
    ALLOWED_IP_LIST = ('203.0.113.0/24', '198.51.100.42/32')
    BLOCKED_IP_LIST = ('203.0.113.99/32')
    COMMENT = '仅允许办公网段与 Agent 出口 IP 访问';

-- 2. 绑定到指定 SQL 用户
ALTER USER agent_bot WITH SET NETWORK POLICY = 'office_and_agent_ips';

-- 3. 查看、修改或解绑
SHOW NETWORK POLICIES;
DESCRIBE NETWORK POLICY office_and_agent_ips;
ALTER NETWORK POLICY office_and_agent_ips SET ALLOWED_IP_LIST = ('203.0.113.0/24');
ALTER USER agent_bot WITH UNSET NETWORK POLICY;
```

- 完整语法请参阅[网络策略 SQL 参考](/sql/sql-commands/ddl/network-policy)（`CREATE`、`ALTER`、`DROP`、`DESCRIBE`、`SHOW`）。
- Databend Cloud 的账号 API Token 也可直接在控制台中单独配置 Token IP 白名单。
- 如需管控 Python 或外部 UDF 的**出站**网络访问，请参阅[UDF 出站网络控制](./06-external-access-integration.md)。
