---
title: GRANT
sidebar_position: 9
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.955"/>

为特定的数据库对象授予权限、角色和所有权。包括：

- 向角色授予权限。
- 将角色分配给用户或其他角色。
- 将所有权转让给角色。

参见：

- [REVOKE](11-revoke.md)
- [SHOW GRANTS](22-show-grants.md)
- [GRANT TO SHARE](../22-share/grant-share.md)：将提供方数据库/表授权给 Share。

> 使用 `GRANT` 或 `REVOKE` 变更角色与权限后，执行 [SYSTEM FLUSH PRIVILEGES](../../50-administration-cmds/flush-privileges.md) 可立即让所有查询节点刷新缓存。

## Syntax

### Granting Privileges

要了解什么是权限以及它是如何工作的，请参见 [Privileges](/guides/security/access-control/privileges)。

:::note[重要]
创建 Ownership 对象的 CREATE 类权限不能直接授予用户，必须先授予角色，再将角色授予用户。这些权限包括：
- CREATE
- CREATE DATABASE
- CREATE WAREHOUSE
- CREATE CONNECTION
- CREATE SEQUENCE
- CREATE PROCEDURE
- CREATE MASKING POLICY
- CREATE ROW ACCESS POLICY

由于 `ALL` 包含上述 CREATE 权限，`GRANT ALL ... TO USER` 也会失败。例如，`GRANT ALL ON *.* TO USER u1` 或 `GRANT CREATE DATABASE ON *.* TO USER u1` 都会失败。正确做法：
```sql
GRANT ALL ON *.* TO ROLE r1;
GRANT ROLE r1 TO USER u1;
```
:::

```sql
GRANT { <privilege> [ , ... ] | ALL [ PRIVILEGES ] }
    ON <privileges_level>
    TO { ROLE <role_name> | [ USER ] <user_name> }
```

其中：

```sql
<privilege> ::=
-- 全局 / 账号级
  { SUPER | GRANT | USAGE | CREATE | DROP | ALTER | ATTACH TABLE
  | CREATE DATABASE | CREATE WAREHOUSE | CREATE CONNECTION | CREATE SEQUENCE
  | CREATE PROCEDURE | CREATE USER | DROP USER | CREATE ROLE | DROP ROLE
  | CREATE MASKING POLICY | APPLY MASKING POLICY
  | CREATE ROW ACCESS POLICY | APPLY ROW ACCESS POLICY }

-- 数据库 / 表 / 视图
  { SELECT | INSERT | UPDATE | DELETE | CREATE | DROP | ALTER | SUPER | USAGE | ATTACH TABLE }

-- Stage
  { READ | WRITE }

-- UDF / Integration
  { USAGE }

-- Connection / Sequence / Procedure
  { ACCESS CONNECTION | ACCESS SEQUENCE | ACCESS PROCEDURE }

-- 动态数据脱敏策略 / 行访问策略
  { APPLY | OWNERSHIP }
```

```sql
privileges_level ::=
    *.*
  | <db_name>.*
  | <db_name>.<tbl_name>
  | MATERIALIZED VIEW [ <db_name>. ]<view_name>
  | STAGE <stage_name>
  | UDF <udf_name>
  | INTEGRATION <integration_name>
  | CONNECTION <connection_name>
  | SEQUENCE <sequence_name>
  | PROCEDURE <procedure_name>
  | MASKING POLICY <policy_name>
  | ROW ACCESS POLICY <policy_name>
```

### 授予物化视图权限

<FunctionDescription description="Introduced or updated: Unreleased"/>

```sql
GRANT SELECT ON MATERIALIZED VIEW [<database_name>.]<view_name> TO ROLE <role_name>;
```

必须显式指定 `MATERIALIZED VIEW` 对象类型。目标必须是已有的物化视图，不能是表、普通视图或通配符。此对象类型仅支持 `SELECT`，不支持 `GRANT ALL`。对物化视图使用普通的 `ON db.view_name` 语法会被拒绝。

此授权允许直接读取，并使对象在 `system.materialized_views` 中可见。它不授予源表访问权限或维护权限。有效的数据库级或全局 `SELECT` 也允许读取。创建物化视图不会自动向创建者授予该视图的所有权或 `SELECT`。升级指导和读取行为见[物化视图](../05-view/materialized-view.md#访问控制要求)。

### 授予 Integration 权限

```sql
GRANT USAGE ON INTEGRATION <integration_name> TO ROLE <role_name>;
GRANT ALL [ PRIVILEGES ] ON INTEGRATION <integration_name> TO ROLE <role_name>;
```

`USAGE` 是唯一的 integration 对象权限，`ALL` 授予的也是该权限。Integration 必须已存在。此权限允许在创建或修改远程 UDF 时引用该对象；创建仍需全局 `SUPER`，修改仍需全局 `ALTER`。调用已有 UDF 不额外要求 integration `USAGE`。

由于 `USAGE` 是唯一的对象权限，`SHOW GRANTS` 可能将其显示为 `ALL ON INTEGRATION`。

管理 integration 和 Network Rule 需要全局 `SUPER`；integration `USAGE` 不授权修改策略。参见[外部访问集成](/guides/security/external-access-integration)。

### 授予 ATTACH TABLE 权限

[ATTACH TABLE](../01-table/92-attach-table.md) 除了需要满足原有的 `CREATE` 权限要求，还需要显式的 `ATTACH TABLE` 权限。可以在数据库级或全局将该权限授予角色，也可以直接授予用户：

```sql
GRANT ATTACH TABLE ON <db_name>.* TO ROLE <role_name>;
GRANT ATTACH TABLE ON *.* TO ROLE <role_name>;
GRANT ATTACH TABLE ON <db_name>.* TO USER <user_name>;
GRANT ATTACH TABLE ON *.* TO USER <user_name>;
```

表级授权会被拒绝。`CREATE`、`SUPER` 和数据库所有权均不包含该权限。内置角色 `account_admin` 包含该权限。数据库级或全局的 `ALL` 也包含该权限。

与 `CREATE` 不同，`ATTACH TABLE` 可以直接授予用户。直接授权不能替代所需的 `CREATE` 权限。

### 授予脱敏策略权限

要针对某个脱敏策略授予权限，可使用以下语句：

```sql
GRANT APPLY ON MASKING POLICY <policy_name> TO ROLE <role_name>
GRANT ALL [ PRIVILEGES ] ON MASKING POLICY <policy_name> TO ROLE <role_name>
GRANT OWNERSHIP ON MASKING POLICY <policy_name> TO ROLE '<role_name>'
```

- `CREATE MASKING POLICY` 允许角色创建策略。
- `APPLY MASKING POLICY`（全局）允许在任意表上设置/解除、描述或删除任何脱敏策略。
- `GRANT APPLY ON MASKING POLICY ...` 可针对单个策略授权，避免授予全局访问。
- OWNERSHIP 赋予对策略的完全控制权。创建脱敏策略后，Databend 会自动将 OWNERSHIP 授予当前角色，并在策略删除时回收。

### 授予 Row Access Policy 权限

要针对某个 Row Access Policy 授权，可使用以下语句：

```sql
GRANT APPLY ON ROW ACCESS POLICY <policy_name> TO ROLE <role_name>
GRANT ALL [ PRIVILEGES ] ON ROW ACCESS POLICY <policy_name> TO ROLE <role_name>
GRANT OWNERSHIP ON ROW ACCESS POLICY <policy_name> TO ROLE '<role_name>'
```

- `CREATE ROW ACCESS POLICY` 允许角色创建或替换行访问策略。
- `APPLY ROW ACCESS POLICY`（全局）允许在任意表上添加/移除、描述或删除所有 Row Access Policy。
- `GRANT APPLY ON ROW ACCESS POLICY ...` 可限制在单个策略上授予 APPLY 权限。
- OWNERSHIP 赋予对 Row Access Policy 的完全控制权，创建者会自动获得 OWNERSHIP 并在策略被删除时自动回收。

### Granting Role

要了解什么是角色以及它是如何工作的，请参见 [Roles](/guides/security/access-control/roles)。

```sql
-- Grant a role to a user
GRANT ROLE <role_name> TO <user_name>

-- Grant a role to a role
GRANT ROLE <role_name> TO ROLE <role_name>
```

:::note
`default_role` 是用户属性，在 `CREATE USER` 或 `ALTER USER` 时设置，`GRANT`/`REVOKE` 不会动它。所以如果你 revoke 了一个恰好是用户 `default_role` 的角色，这个设置还在，但角色成员关系已经没了。需要手动 `ALTER USER ... WITH DEFAULT_ROLE` 来更新。
:::

### Granting Ownership

要了解什么是所有权以及它是如何工作的，请参见 [Ownership](/guides/security/access-control/ownership)。

```sql
-- Grant ownership of a specific table within a database to a role
GRANT OWNERSHIP ON <database_name>.<table_name> TO ROLE '<role_name>'

-- Grant ownership of a stage to a role
GRANT OWNERSHIP ON STAGE <stage_name> TO ROLE '<role_name>'

-- Grant ownership of a user-defined function (UDF) to a role
GRANT OWNERSHIP ON UDF <udf_name> TO ROLE '<role_name>'
```

## Examples

### Example 1: Granting Privileges to a Role

创建一个角色：

```sql
CREATE ROLE user1_role;
```

将 `default` 数据库中所有现有表的 `ALL` 权限授予角色 `user1_role`：

```sql
GRANT ALL ON default.* TO ROLE user1_role;
```

```sql
SHOW GRANTS FOR ROLE user1_role;
+-------------------------------------------------+
| Grants                                          |
+-------------------------------------------------+
| GRANT ALL ON 'default'.* TO ROLE 'user1_role'   |
+-------------------------------------------------+
```

将所有数据库的 `ALL` 权限授予角色 `user1_role`：

```sql
GRANT ALL ON *.* TO ROLE user1_role;
```

```sql
SHOW GRANTS FOR ROLE user1_role;
+-------------------------------------------------+
| Grants                                          |
+-------------------------------------------------+
| GRANT ALL ON 'default'.* TO ROLE 'user1_role'   |
| GRANT ALL ON *.* TO ROLE 'user1_role'           |
+-------------------------------------------------+
```

将名为 `s1` 的 Stage 的 `ALL` 权限授予角色 `user1_role`：

```sql
GRANT ALL ON STAGE s1 TO ROLE user1_role;
```

```sql
SHOW GRANTS FOR ROLE user1_role;
+--------------------------------------------------+
| Grants                                           |
+--------------------------------------------------+
| GRANT ALL ON STAGE s1 TO ROLE 'user1_role'       |
+--------------------------------------------------+
```

将名为 `f1` 的 UDF 的 `ALL` 权限授予角色 `user1_role`：

```sql
GRANT ALL ON UDF f1 TO ROLE user1_role;
```

```sql
SHOW GRANTS FOR ROLE user1_role;
+--------------------------------------------------+
| Grants                                           |
+--------------------------------------------------+
| GRANT ALL ON UDF f1 TO ROLE 'user1_role'         |
+--------------------------------------------------+
```

### Example 2: Granting Specific Privileges to a Role

将 `mydb` 数据库中所有现有表的 `SELECT` 权限授予角色 `role1`：

创建角色：

```sql
CREATE ROLE role1;
```

将权限授予角色：

```sql
GRANT SELECT ON mydb.* TO ROLE role1;
```

显示角色的授权：

```sql
SHOW GRANTS FOR ROLE role1;
+-------------------------------------+
| Grants                              |
+-------------------------------------+
| GRANT SELECT ON 'mydb'.* TO 'role1' |
+-------------------------------------+
```

### Example 3: Granting a Role to a User

创建用户：

```sql
CREATE USER user1 IDENTIFIED BY 'abc123' WITH DEFAULT_ROLE = 'role1';
```

角色 `role1` 的授权是：

```sql
SHOW GRANTS FOR ROLE role1;
+-------------------------------------+
| Grants                              |
+-------------------------------------+
| GRANT SELECT ON 'mydb'.* TO 'role1' |
+-------------------------------------+
```

将角色 `role1` 授予用户 `user1`：

```sql
 GRANT ROLE role1 TO user1;
```

现在，用户 `user1` 的授权是：

```sql
SHOW GRANTS FOR user1;
+-------------------------------------+
| Grants                              |
+-------------------------------------+
| GRANT ROLE role1 TO 'user1'@'%'     |
+-------------------------------------+
```

### Example 4: Granting Ownership to a Role

```sql
-- Grant ownership of all tables in the 'finance_data' database to the role 'data_owner'
GRANT OWNERSHIP ON finance_data.* TO ROLE 'data_owner';

-- Grant ownership of the table 'transactions' in the 'finance_data' schema to the role 'data_owner'
GRANT OWNERSHIP ON finance_data.transactions TO ROLE 'data_owner';

-- Grant ownership of the stage 'ingestion_stage' to the role 'data_owner'
GRANT OWNERSHIP ON STAGE ingestion_stage TO ROLE 'data_owner';

-- Grant ownership of the user-defined function 'calculate_profit' to the role 'data_owner'
GRANT OWNERSHIP ON UDF calculate_profit TO ROLE 'data_owner';
```

### Example 5: Granting Masking Policy Privileges

```sql
-- 授权角色创建脱敏策略
GRANT CREATE MASKING POLICY ON *.* TO ROLE security_admin;

-- 在 security_admin 角色下创建策略
CREATE MASKING POLICY email_mask AS (val STRING) RETURNS STRING -> '***';

-- 仅允许 pii_readers 角色在表列上应用该策略
GRANT APPLY ON MASKING POLICY email_mask TO ROLE pii_readers;

-- 查看策略的授权情况
SHOW GRANTS ON MASKING POLICY email_mask;
```

### Example 6: Granting Row Access Policy Privileges

```sql
-- 授权角色创建 Row Access Policy
GRANT CREATE ROW ACCESS POLICY ON *.* TO ROLE row_policy_admin;

-- 在 row_policy_admin 角色下定义策略
CREATE ROW ACCESS POLICY rap_region AS (region STRING) RETURNS BOOLEAN -> region = 'APAC';

-- 授权角色在表上应用该策略
GRANT APPLY ON ROW ACCESS POLICY rap_region TO ROLE apac_only;

-- 查看策略授权
SHOW GRANTS ON ROW ACCESS POLICY rap_region;
```
