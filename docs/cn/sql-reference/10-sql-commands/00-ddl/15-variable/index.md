---
title: SQL 变量
sidebar_label: SQL 变量
---

SQL 变量允许你在会话中存储和管理临时数据，使脚本更具动态性和可重用性。

## 变量命令

| 命令 | 描述 |
|---------|-------------|
| [SET VARIABLE](set-variable.md) | 创建或修改会话或用户变量。 |
| [UNSET VARIABLE](unset-variable.md) | 删除用户定义的变量。 |
| [SHOW VARIABLES](show-variables.md) | 显示系统和用户变量的当前值。 |

`SHOW VARIABLES` 命令还有一个对应的表函数，即 [`SHOW_VARIABLES`](../../../20-sql-functions/17-table-functions/show-variables.md)，它以表格格式返回相同的信息，以便进行更丰富的筛选和查询。

## 使用变量进行查询

你可以在语句中引用变量，以进行动态值替换或在运行时构建对象名称。

### 使用 `$` 和 `getvariable()` 访问变量

使用 `$` 符号或 `getvariable()` 函数将变量值直接嵌入查询中。

```sql title='示例：'
-- 设置一个变量用作筛选值
SET VARIABLE threshold = 100;

-- 在查询中使用 $ 引用变量
SELECT * FROM sales WHERE amount > $threshold;

-- 或者，使用 getvariable() 函数
SELECT * FROM sales WHERE amount > getvariable('threshold');
```

### 使用 `IDENTIFIER` 访问对象

`IDENTIFIER` 关键字允许你引用名称存储在变量中的数据库对象，从而实现灵活的查询构建。

```sql title='示例：'
-- 创建一个包含销售数据的表
CREATE TABLE sales_data (region TEXT, sales_amount INT, month TEXT) AS
SELECT 'North', 5000, 'January' UNION ALL
SELECT 'South', 3000, 'January';

select * from sales_data;

-- 为表名和列名设置变量
SET VARIABLE table_name = 'sales_data';
SET VARIABLE column_name = 'sales_amount';

-- 使用 IDENTIFIER 在查询中动态引用表和列
SELECT region, IDENTIFIER($column_name)
FROM IDENTIFIER($table_name)
WHERE IDENTIFIER($column_name) > 4000;
```

## 使用说明 {/* #usage-notes */}

- 引用未定义的变量时，`$name` 返回 `NULL`，不会报错。请注意检查变量名的拼写。
- 会话变量只在当前会话中有效。如果直接调用 HTTP API，请在下一个请求中带上上一个响应返回的 `session` 对象，否则下一个请求读不到该变量。
- `IDENTIFIER()` 的参数只能是变量。`IDENTIFIER('sales_data')` 和 `IDENTIFIER($db || '.' || $t)` 都会返回语法错误。
- 每个变量只存一个名字。Databend 会把 `'mydb.sales_data'` 这样的值当作一个表名。请把库名和表名分别存进两个变量：

  ```sql
  SET VARIABLE db = 'mydb';
  SET VARIABLE t = 'sales_data';
  SELECT * FROM IDENTIFIER($db).IDENTIFIER($t);
  ```

在存储过程和脚本中使用变量，请参阅[存储过程与 SQL 脚本](/sql/stored-procedure-scripting#referencing-variables-in-sql-statements)。
