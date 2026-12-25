---
title: ALTER USER
sidebar_position: 2
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.956"/>

Modifies a user account, including:

- Changing the user's password and authentication type.
- Setting or unsetting a password policy.
- Setting or unsetting a network policy.
- Setting or modifying the default role. If it is not explicitly set, Databend will default to using the built-in role `public` as the default role.

## Syntax

```sql
-- Modify password / authentication type
ALTER USER <name> IDENTIFIED [ WITH auth_type ] [ BY '<new_password>' ] [ WITH MUST_CHANGE_PASSWORD = true | false ]

-- Require user to modify password at next login
ALTER USER <name> WITH MUST_CHANGE_PASSWORD = true

-- Modify password for currently logged-in user
ALTER USER USER() IDENTIFIED BY '<new_password>'

-- Set password policy
ALTER USER <name> WITH SET PASSWORD POLICY = '<policy_name>'

-- Unset password policy
ALTER USER <name> WITH UNSET PASSWORD POLICY

-- Set network policy
ALTER USER <name> WITH SET NETWORK POLICY = '<policy_name>'

-- Unset network policy
ALTER USER <name> WITH UNSET NETWORK POLICY

-- Set default role
ALTER USER <name> WITH DEFAULT_ROLE = '<role_name>'

-- Set default warehouse
ALTER USER <name> WITH DEFAULT_WAREHOUSE = '<warehouse_name>'

-- Enable or disable user
ALTER USER <name> WITH DISABLED = true | false

-- Set workload group
ALTER USER <name> WITH SET WORKLOAD GROUP = '<workload_group_name>'

-- Unset workload group
ALTER USER <name> WITH UNSET WORKLOAD GROUP

-- Add or remove public keys (for key_pair authentication)
ALTER USER <name> WITH ADD PUBLIC_KEY = '<public_key>' [ LABEL = '<label>' ]
ALTER USER <name> WITH REMOVE PUBLIC_KEY { LABEL = '<label>' | FINGERPRINT = '<sha256_fingerprint>' }
```

- *auth_type* can be `double_sha1_password` (default), `sha256_password`, `no_password`, `jwt`, or `key_pair`.
- When `MUST_CHANGE_PASSWORD` is set to `true`, the user must change their password at the next login. Please note that this takes effect only for users who have never changed their password since their account was created. If a user has ever changed their password themselves, then they do not need to change it again.
- `ALTER USER ... WITH DEFAULT_ROLE` checks that the role exists and is already available to the target user through a direct grant or role inheritance, matching the role availability checks at login and in `SET ROLE`. It does not add a direct grant. If either check fails, the entire statement fails without changing the user, even if the executing user has the `GRANT` privilege.
- Changing the default role requires the global `ALTER` privilege. It does not require the `GRANT` privilege. Granting a missing role is a separate operation that requires `GRANT`.
- Changing the default role keeps all existing role grants. The built-in role `public` is available to every user and does not require an explicit grant. Selecting it does not add a role grant.
- Reassigning the same default role still checks that the role exists and is available to the target user. Password changes and other unrelated updates do not restore a revoked default-role grant.
- Unlike `ALTER USER`, [CREATE USER](01-user-create-user.md) grants the specified non-`public` default role when it creates the user. Both commands keep `public` implicit.
- `DEFAULT_WAREHOUSE` sets the default warehouse for the user.
- `ADD PUBLIC_KEY` and `REMOVE PUBLIC_KEY` manage public keys for users configured with `key_pair` authentication.
- `DISABLED` allows you to enable or disable a user. Disabled users cannot log in to Databend until they are enabled (for example, `ALTER USER user1 WITH DISABLED = true;`). You can also set `DISABLED = true` in [CREATE USER](01-user-create-user.md).


## Examples

### Example 1: Changing Password & Authentication Type

```sql
CREATE USER user1 IDENTIFIED BY 'abc123';

SHOW USERS;
+-----------+----------+----------------------+---------------+
| name      | hostname | auth_type            | is_configured |
+-----------+----------+----------------------+---------------+
| user1     | %        | double_sha1_password | NO            |
+-----------+----------+----------------------+---------------+

ALTER USER user1 IDENTIFIED WITH sha256_password BY '123abc';

SHOW USERS;
+-------+----------+-----------------+---------------+
| name  | hostname | auth_type       | is_configured |
+-------+----------+-----------------+---------------+
| user1 | %        | sha256_password | NO            |
+-------+----------+-----------------+---------------+

ALTER USER 'user1' IDENTIFIED WITH no_password;

show users;
+-------+----------+-------------+---------------+
| name  | hostname | auth_type   | is_configured |
+-------+----------+-------------+---------------+
| user1 | %        | no_password | NO            |
+-------+----------+-------------+---------------+
```

### Example 2: Setting & Unsetting Network Policy

```sql
SHOW NETWORK POLICIES;

Name        |Allowed Ip List          |Blocked Ip List|Comment    |
------------+-------------------------+---------------+-----------+
test_policy |192.168.10.0,192.168.20.0|               |new comment|
test_policy1|192.168.100.0/24         |               |           |

CREATE USER user1 IDENTIFIED BY 'abc123';

ALTER USER user1 WITH SET NETWORK POLICY='test_policy';

ALTER USER user1 WITH SET NETWORK POLICY='test_policy1';

ALTER USER user1 WITH UNSET NETWORK POLICY;
```

### Example 3: Setting Default Role

1. Create `developer`, which inherits `writer`, and grant `developer` to the user. The inherited `writer` role can be selected as the default without granting it directly:

```sql title='Connect as user "root":'
CREATE ROLE developer;
CREATE ROLE writer;
GRANT ROLE writer TO ROLE developer;
CREATE USER user1 IDENTIFIED BY 'abc123';

GRANT ROLE developer TO USER user1;

ALTER USER user1 WITH DEFAULT_ROLE = 'writer';
```

The user's only direct role grant remains `developer`; `ALTER USER` sets the default to the inherited `writer` role without adding a grant. If `writer` is neither directly granted nor reachable through role inheritance, the statement fails.

2. Verify the default role of user "user1" using the [SHOW ROLES](04-user-show-roles.md) command:

Connect again as `user1`:

```bash
bendsql --user user1 --password abc123
```

```sql
SHOW ROLES;
```

The `writer` row has `is_current` and `is_default` set to `true`. The list still includes `developer`.

### Example 4: Setting & Unsetting Workload Group

```sql
CREATE USER user1 IDENTIFIED BY 'abc123';

ALTER USER user1 WITH SET WORKLOAD GROUP='wg';

ALTER USER user1 WITH SET WORKLOAD GROUP='wg1';

ALTER USER user1 WITH UNSET WORKLOAD GROUP;
```
