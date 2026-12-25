---
title: Network Policy
sidebar_label: Network Policy
---

A **Network Policy** restricts which client IPv4 addresses or CIDR blocks can authenticate to Databend (`BLOCKED_IP_LIST` takes precedence when an IP matches both lists).

## Create & Attach a Network Policy

```sql
-- 1. Create an IP policy (always include your own admin IP!)
CREATE NETWORK POLICY office_and_agent_ips
    ALLOWED_IP_LIST = ('203.0.113.0/24', '198.51.100.42/32')
    BLOCKED_IP_LIST = ('203.0.113.99/32')
    COMMENT = 'Allow office CIDR and AI agent egress IP';

-- 2. Bind to a SQL user
ALTER USER agent_bot WITH SET NETWORK POLICY = 'office_and_agent_ips';

-- 3. Inspect, update, or detach
SHOW NETWORK POLICIES;
DESCRIBE NETWORK POLICY office_and_agent_ips;
ALTER NETWORK POLICY office_and_agent_ips SET ALLOWED_IP_LIST = ('203.0.113.0/24');
ALTER USER agent_bot WITH UNSET NETWORK POLICY;
```

- See [Network Policy DDL](/sql/sql-commands/ddl/network-policy) for all SQL statements (`CREATE`, `ALTER`, `DROP`, `DESCRIBE`, `SHOW`).
- For Databend Cloud REST API tokens, you can also configure per-token IP allowlists in the Cloud console.
- To govern **outbound** network calls from Python or Arrow Flight UDFs, see [External Access Integrations](./06-external-access-integration.md).
