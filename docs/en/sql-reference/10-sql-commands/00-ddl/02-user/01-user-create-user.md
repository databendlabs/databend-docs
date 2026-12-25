---
title: CREATE USER
sidebar_position: 1
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.956"/>

Creates a SQL user for connecting to Databend. Users must be granted appropriate privileges to access databases and perform operations.

See also:
- [GRANT](10-grant.md)
- [ALTER USER](03-user-alter-user.md)
- [DROP USER](02-user-drop-user.md)

## Syntax

```sql
CREATE [ OR REPLACE ] USER [ IF NOT EXISTS ] <name>
    IDENTIFIED [ WITH <auth_type> ] [ BY '<password>' ]
    [ WITH <user_option> [ , ... ] ]

<user_option> ::=
      MUST_CHANGE_PASSWORD = true | false
    | SET PASSWORD POLICY = '<policy_name>'
    | SET NETWORK POLICY = '<policy_name>'
    | SET WORKLOAD GROUP = '<workload_group_name>'
    | DEFAULT_ROLE = '<role_name>'
    | DEFAULT_WAREHOUSE = '<warehouse_name>'
    | DISABLED = true | false
    | ADD PUBLIC_KEY = '<public_key>' [ LABEL = '<label>' ]
```

**Parameters:**
- `<name>`: Username (cannot contain single quotes, double quotes, backspace, or form feed characters)
- `<auth_type>`: Authentication type — `double_sha1_password` (default), `sha256_password`, `no_password`, `jwt`, or `key_pair`
- `BY '<password>'`: Password or key credential. Optional for authentication types such as `no_password` or `jwt`; for `key_pair`, supply a public key (PEM or base64)
- `MUST_CHANGE_PASSWORD`: When `true`, user must change password at first login
- `SET PASSWORD POLICY` / `SET NETWORK POLICY` / `SET WORKLOAD GROUP`: Assigns a password policy, network policy, or workload group to the user
- `DEFAULT_ROLE`: Sets the default role. The role must exist. Non-`public` roles are granted to the new user; `public` remains implicit.
- `DEFAULT_WAREHOUSE`: Sets the default warehouse for the user
- `DISABLED`: When `true`, user is created in disabled state and cannot log in
- `ADD PUBLIC_KEY`: Adds a public key with an optional `LABEL` for `key_pair` authentication

## Default Role Behavior

When you specify `DEFAULT_ROLE`, Databend checks that the role exists. For a non-`public` role, it also grants the role to the new user, so you do not need a separate `GRANT ROLE` statement. The user activates this role by default at login.

Creating a user requires the global `CREATE USER` privilege. Specifying a non-`public` default role also requires the global `GRANT` privilege. `DEFAULT_ROLE = public` requires no additional `GRANT` privilege and does not add an explicit role grant, because `public` is available to every user. If the role does not exist, the statement fails without creating or replacing the user.

`CREATE USER IF NOT EXISTS` does not change an existing user's default role or grants. To change an existing user's default role, use [ALTER USER](03-user-alter-user.md). The role must already be available to the target user through a direct grant or role inheritance, or be the implicit `public` role.

## Examples

### Example 1: Full Access Across All Databases

Create a user with full read/write access across all databases:

```sql
-- Create a role with global access
CREATE ROLE full_access_role;
GRANT ALL ON *.* TO ROLE full_access_role;

-- Create the user and assign the role
CREATE USER admin_user IDENTIFIED BY 'SecurePass456!' WITH DEFAULT_ROLE = 'full_access_role';
```

### Example 2: Read-Only Access Across All Databases

Create a user that can only query data, suitable for dashboards or BI tools:

```sql
-- Create a read-only role
CREATE ROLE readonly_role;
GRANT SELECT ON *.* TO ROLE readonly_role;

-- Create the user
CREATE USER readonly_user IDENTIFIED BY 'ReadOnly789!' WITH DEFAULT_ROLE = 'readonly_role';
```

### Example 3: Single-Database Access

Create a role, grant database privileges, and assign the role to a user:

```sql
-- Create a role and grant database privileges
CREATE ROLE data_analyst_role;
GRANT SELECT, INSERT ON default.* TO ROLE data_analyst_role;

-- Create a new user and assign the role
CREATE USER data_analyst IDENTIFIED BY 'secure_password123' WITH DEFAULT_ROLE = 'data_analyst_role';
```

Verify the role and permissions:
```sql
SHOW GRANTS FOR ROLE data_analyst_role;
```

### Example 4: Create Users with Different Authentication Types

```sql
-- Create user with default authentication
CREATE USER user1 IDENTIFIED BY 'abc123';

-- Create user with SHA256 authentication
CREATE USER user2 IDENTIFIED WITH sha256_password BY 'abc123';
```
