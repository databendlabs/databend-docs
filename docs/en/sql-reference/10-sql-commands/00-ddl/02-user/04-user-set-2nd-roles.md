---
title: SET SECONDARY ROLES
sidebar_position: 6
---

Activates all secondary roles for the current session. This means that all secondary roles granted to the user will be active, extending the user's privileges. For more information about the active role and secondary roles, see [Active Role & Secondary Roles](/guides/security/access-control/roles#active-role--secondary-roles).

See also: [SET ROLE](04-user-set-role.md)

## Syntax

```sql
SET SECONDARY ROLES { ALL | NONE }
```

| Parameter | Default | Description                                                                                                                                                                                     |
|-----------|---------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ALL       | Yes     | Activates all secondary roles granted to the user for the current session, in addition to the active role. This enables the user to utilize the privileges associated with all secondary roles. |
| NONE      | No      | Deactivates all secondary roles for the current session, meaning only the active role's privileges are active. This restricts the user's privileges to those granted by the active role alone.  |

:::note
Secondary roles do not authorize object creation, such as `CREATE DATABASE` or `CREATE TABLE`. Databend checks creation privileges only against the active role. The active role also becomes the owner of the new object. Before you create an object, use [SET ROLE](04-user-set-role.md) to switch to a role that has the creation privilege. For more information, see [Ownership](/guides/security/access-control/ownership#creation-privileges-and-the-current-role).
:::

## Examples

This example shows how secondary roles work and how to activate and deactivate them.

1. Creating a table and roles as user root.

First, let's create a table with some data, and two roles, `admin` and `analyst`:

```sql
CREATE DATABASE sales;

CREATE TABLE sales.orders (id INT, amount DECIMAL(10, 2));

INSERT INTO sales.orders VALUES (1, 100.00);

CREATE ROLE admin;

CREATE ROLE analyst;
```

2. Granting privileges.

Next, let's grant some privileges to each role. For example, we'll grant the `admin` role the ability to create databases, and the `analyst` role the ability to select from tables in `sales`:

```sql
GRANT CREATE DATABASE ON *.* TO ROLE admin;

GRANT SELECT ON sales.* TO ROLE analyst;
```

3. Creating a user.

Now, let's create a user:

```sql
CREATE USER 'user1' IDENTIFIED BY 'password';
```

4. Assigning roles.

Assign both roles to the user:

```sql
GRANT ROLE admin TO 'user1';

GRANT ROLE analyst TO 'user1';
```

5. Setting the active role.

Now, let's log in to Databend as `user1`, then set the active role to `admin`.

```sql
SET ROLE admin;
```

The active role `admin` does not have the SELECT privilege. All secondary roles are activated by default, so `user1` can query the table with the SELECT privilege of the secondary role `analyst`:

```sql
SELECT * FROM sales.orders;
╭────────────────────────────────────────────╮
│        id       │          amount          │
│ Nullable(Int32) │ Nullable(Decimal(10, 2)) │
├─────────────────┼──────────────────────────┤
│               1 │                   100.00 │
╰────────────────────────────────────────────╯
```

6. Deactivating secondary roles.

When all secondary roles are deactivated, only the privileges of the active role `admin` apply. The query fails:

```sql
SET SECONDARY ROLES NONE;

SELECT * FROM sales.orders;
error: APIError: QueryFailed: [1063]Permission denied: privilege [Select] is required on 'default'.'sales'.'orders' for user 'user1'@'%' with roles [admin,public]
```

7. Creating a database.

Secondary roles do not authorize object creation. If the active role is `analyst`, creating a database fails, even though all secondary roles are active and the secondary role `admin` has the CREATE DATABASE privilege:

```sql
SET SECONDARY ROLES ALL;

SET ROLE analyst;

CREATE DATABASE my_db;
error: APIError: QueryFailed: [1063]Permission denied: privilege [CreateDatabase] is required on *.* for user 'user1'@'%' with roles [analyst]. Note: Please ensure that your current role have the appropriate permissions to create a new Object
```

Switch the active role to `admin` to create the database. The role `admin` becomes the owner of `my_db`:

```sql
SET ROLE admin;

CREATE DATABASE my_db;
```
