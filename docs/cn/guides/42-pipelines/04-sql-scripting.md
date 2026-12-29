---
title: SQL 脚本与变量
sidebar_label: SQL 脚本与变量
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

在 Databend 中，可以用变量给查询传参，用脚本写判断和循环，再把脚本封装成存储过程，或交给 [Task](./02-tasks.md) 定时执行。本文按场景介绍这些用法。完整语法见 [SQL 变量](/sql/sql-commands/ddl/variable) 和 [存储过程与 SQL 脚本](/sql/stored-procedure-scripting)。

## 两类变量 {/* #two-kinds-of-variables */}

| | 会话变量 | 脚本变量 |
|---|---|---|
| 定义 | `SET VARIABLE x = ...` | `LET x := ...` |
| 作用范围 | 当前会话 | 声明它的 `BEGIN ... END` 块 |
| 在 SQL 语句中引用 | `$x` | `:x` |
| 在脚本代码中引用 | `$x` | `x` |

会话变量适合交互式查询。脚本变量用于脚本、存储过程和 Task。

## 准备示例数据 {/* #prepare-sample-data */}

```sql
CREATE DATABASE IF NOT EXISTS demo;
USE demo;

CREATE OR REPLACE TABLE orders (id INT, region STRING, amount INT, created_at DATE);

INSERT INTO orders VALUES
    (1, 'North', 120, today()),
    (2, 'North', 80,  today()),
    (3, 'South', 300, today() - 1);
```

## 场景一：交互查询时复用参数 {/* #scenario-1-reuse-parameters-in-interactive-queries */}

把条件设成会话变量，后续查询都引用它。要改条件时，只改变量。

```sql
SET VARIABLE region = 'North';
SET VARIABLE min_amount = 100;

SELECT * FROM orders WHERE region = $region AND amount > $min_amount;
```

变量的值要当作表名或列名使用时，用 `IDENTIFIER()`：

```sql
SET VARIABLE t = 'orders';
SELECT count(*) FROM IDENTIFIER($t);
```

## 场景二：在脚本中做判断 {/* #scenario-2-add-conditions-in-a-script */}

脚本写在 `EXECUTE IMMEDIATE $$ ... $$` 中。在 SQL 语句（包括子查询）中引用变量时要加冒号，在 `IF` 等脚本代码中不加：

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET min_amount := 100;
    LET big := (SELECT count(*) FROM orders WHERE amount > :min_amount); -- SQL：:min_amount
    IF big > 0 THEN                                                     -- 脚本代码：big
        RETURN 'big orders: ' || big;
    END IF;
    RETURN 'no big orders';
END;
$$;
```

:::caution
在 SQL 语句和子查询中请统一使用 `:name` 引用脚本变量，避免与列名冲突。在独立 SQL 语句（如 `RETURN TABLE(SELECT ...)`）中漏写冒号会把同名标识符当作列（`WHERE region = region` 变成列与自身比较）；在脚本表达式的子查询（如 `LET x := (SELECT ...)`）中，与列名冲突的无冒号写法会直接报歧义错误。
:::

## 场景三：封装成存储过程 {/* #scenario-3-put-the-logic-in-a-stored-procedure */}

存储过程的参数就是脚本变量，在 SQL 中同样要加冒号：

```sql
CREATE OR REPLACE PROCEDURE region_total(region STRING)
RETURNS INT
LANGUAGE SQL
AS $$
BEGIN
    RETURN (SELECT sum(amount) FROM orders WHERE orders.region = :region);
END;
$$;

CALL PROCEDURE region_total('North');
```

## 场景四：用 Task 定时检查数据 {/* #scenario-4-check-data-on-a-schedule-with-a-task */}

:::note
Task 和通知功能仅在 Databend Cloud 中开箱即用。
:::

把脚本放进 Task，就能定时执行。下面的 Task 每小时检查一次，如果 `orders` 当天还没有数据，就发送通知：

```sql
CREATE OR REPLACE TASK check_orders
    WAREHOUSE = 'etl_wh'
    SCHEDULE = 60 MINUTE
AS
EXECUTE IMMEDIATE $$
BEGIN
    LET today_cnt := (SELECT count(*) FROM demo.orders WHERE created_at = today());
    IF today_cnt = 0 THEN
        SELECT * FROM send_notification('feishu_alerts', 'orders 今天还没有数据');
    END IF;
END;
$$;
```

:::tip
Task 中的表名要带上库名，例如 `demo.orders`。Task 在新的会话中运行，当前库是 `default`。如果表名不带库名，Databend 会到 `default` 库中查找这张表。
:::

`send_notification` 需要先创建通知集成，见 [通过 SQL 发送通知](/guides/cloud/administration/notifications)。在脚本中要用 `SELECT * FROM send_notification(...)`，不能用 `CALL`。

## 场景五：动态表名和动态 SQL {/* #scenario-5-dynamic-table-names-and-dynamic-sql */}

表名来自变量时，用 `IDENTIFIER(:t)`：

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET t := 'orders';
    RETURN TABLE(SELECT count(*) AS c FROM IDENTIFIER(:t));
END;
$$;
```

整条语句要在运行时拼出来时，先把语句存进变量，再用 `EXECUTE IMMEDIATE :q` 执行：

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET q := 'SELECT region, sum(amount) AS total FROM orders GROUP BY region';
    LET rs RESULTSET := EXECUTE IMMEDIATE :q;
    RETURN TABLE(rs);
END;
$$;
```

把外部输入拼进 SQL 之前，请先校验，避免执行意外的语句。

## 常见问题 {/* #troubleshooting */}

- **报错 `column x doesn't exist`，而 `x` 是脚本变量**：SQL 语句中漏写了冒号，改成 `:x`。见 [在 SQL 语句中引用变量](/sql/stored-procedure-scripting#referencing-variables-in-sql-statements)。
- **会话变量的值是 `NULL`**：变量没有定义，或者名字拼错了。引用未定义的会话变量不会报错。
- **脚本中的 `SELECT` 没有返回结果**：脚本中单独的 `SELECT` 不返回结果。要查看值，请使用 `RETURN TABLE(SELECT ...)`。
- **脚本中 `CALL system$...` 报错 1002**：脚本不支持 `CALL system$<function>(...)`，请改用 `SELECT * FROM <function>(...)`。
