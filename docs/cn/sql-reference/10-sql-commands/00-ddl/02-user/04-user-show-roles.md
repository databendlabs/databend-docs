---
title: SHOW ROLES
sidebar_position: 6
---

列出分配给当前用户的所有角色。

## 语法

```sql
SHOW ROLES [ LIKE '<pattern>' | WHERE <expr> ] [ LIMIT <limit> ]
```

## 输出

该命令以表格形式返回结果，包含以下列：

| 列                   | 描述                                           |
|----------------------|------------------------------------------------|
| name                 | 角色名称。                                     |
| inherited_roles      | 当前角色继承的角色数量。                       |
| inherited_roles_name | 当前角色继承的角色名称列表（以逗号分隔）。     |
| is_current           | 指示角色当前是否处于活动状态。                 |
| is_default           | 指示角色是否为用户的默认角色。                 |
| comment              | 角色的注释说明。                               |

## 示例

```sql
SHOW ROLES;

┌────────────────────────────────────────────────────────────────────────────────────────┐
│    name   │ inherited_roles │ inherited_roles_name │ is_current │ is_default │ comment │
├───────────┼─────────────────┼──────────────────────┼────────────┼────────────┼─────────┤
│ developer │               1 │ writer               │ false      │ false      │         │
│ public    │               0 │                      │ false      │ false      │         │
│ writer    │               0 │                      │ true       │ true       │         │
└────────────────────────────────────────────────────────────────────────────────────────┘
```