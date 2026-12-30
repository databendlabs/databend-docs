---
title: SET SECONDARY ROLES
sidebar_position: 6
---

激活当前会话的所有二级角色。这意味着授予用户的所有二级角色都将处于活动状态，从而扩展用户的权限。有关活动角色和二级角色的更多信息，请参见 [活动角色和二级角色](/guides/security/access-control/roles#active-role--secondary-roles)。

另请参阅：[SET ROLE](04-user-set-role.md)

## 句法

```sql
SET SECONDARY ROLES { ALL | NONE }
```

| 参数 | 默认 | 描述                                                                                                               |
| ---- | ---- | ------------------------------------------------------------------------------------------------------------------ |
| ALL  | Yes  | 激活当前会话授予用户的所有二级角色，以及活动角色。这使用户能够利用与所有二级角色关联的权限。                       |
| NONE | No   | 停用当前会话的所有二级角色，这意味着只有活动角色的权限处于活动状态。这会将用户的权限限制为仅由活动角色授予的权限。 |

:::note
二级角色不能授权创建对象，例如 `CREATE DATABASE` 或 `CREATE TABLE`。Databend 只根据活动角色的权限检查创建权限。活动角色也会成为新对象的所有者。创建对象前，请使用 [SET ROLE](04-user-set-role.md) 切换到拥有创建权限的角色。更多信息，请参见 [所有权](/guides/security/access-control/ownership)。
:::

## 示例

本示例展示了二级角色如何工作以及如何激活/停用它们。

1. 以 root 用户身份创建表和角色。

首先，让我们创建一个包含数据的表，以及两个角色 `admin` 和 `analyst`：

```sql
CREATE DATABASE sales;

CREATE TABLE sales.orders (id INT, amount DECIMAL(10, 2));

INSERT INTO sales.orders VALUES (1, 100.00);

CREATE ROLE admin;

CREATE ROLE analyst;
```

2. 授予权限。

接下来，让我们授予每个角色一些权限。例如，我们将授予 `admin` 角色创建数据库的权限，并授予 `analyst` 角色查询 `sales` 中表的权限：

```sql
GRANT CREATE DATABASE ON *.* TO ROLE admin;

GRANT SELECT ON sales.* TO ROLE analyst;
```

3. 创建用户。

现在，让我们创建一个用户：

```sql
CREATE USER 'user1' IDENTIFIED BY 'password';
```

4. 分配角色。

将两个角色分配给用户：

```sql
GRANT ROLE admin TO 'user1';

GRANT ROLE analyst TO 'user1';
```

5. 设置活动角色。

现在，让我们以 `user1` 身份登录 Databend，并将活动角色设置为 `admin`。

```sql
SET ROLE admin;
```

活动角色 `admin` 没有 SELECT 权限。默认情况下，所有二级角色都处于激活状态，因此 `user1` 可以通过二级角色 `analyst` 的 SELECT 权限查询该表：

```sql
SELECT * FROM sales.orders;
╭────────────────────────────────────────────╮
│        id       │          amount          │
│ Nullable(Int32) │ Nullable(Decimal(10, 2)) │
├─────────────────┼──────────────────────────┤
│               1 │                   100.00 │
╰────────────────────────────────────────────╯
```

6. 停用二级角色。

停用所有二级角色后，只有活动角色 `admin` 的权限生效，查询将失败：

```sql
SET SECONDARY ROLES NONE;

SELECT * FROM sales.orders;
error: APIError: QueryFailed: [1063]Permission denied: privilege [Select] is required on 'default'.'sales'.'orders' for user 'user1'@'%' with roles [admin,public]
```

7. 创建数据库。

二级角色不能授权创建对象。如果活动角色是 `analyst`，即使所有二级角色都已激活，且二级角色 `admin` 拥有 CREATE DATABASE 权限，创建数据库也会失败：

```sql
SET SECONDARY ROLES ALL;

SET ROLE analyst;

CREATE DATABASE my_db;
error: APIError: QueryFailed: [1063]Permission denied: privilege [CreateDatabase] is required on *.* for user 'user1'@'%' with roles [analyst]. Note: Please ensure that your current role have the appropriate permissions to create a new Object
```

将活动角色切换为 `admin` 后即可创建数据库，`admin` 角色会成为 `my_db` 的所有者：

```sql
SET ROLE admin;

CREATE DATABASE my_db;
```
