---
title: SQL Scripting and Variables
sidebar_label: SQL Scripting & Variables
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

In Databend, you can use variables to pass values to queries. You can use scripts to add conditions and loops. You can put a script in a stored procedure, or run it on a schedule with a [task](./02-tasks.md). This guide shows these uses by scenario. For the full syntax, see [SQL Variables](/sql/sql-commands/ddl/variable) and [Stored Procedure & SQL Scripting](/sql/stored-procedure-scripting).

## Two Kinds of Variables

| | Session variable | Script variable |
|---|---|---|
| Definition | `SET VARIABLE x = ...` | `LET x := ...` |
| Scope | The current session | The `BEGIN ... END` block that declares it |
| Reference in a SQL statement | `$x` | `:x` |
| Reference in script code | `$x` | `x` |

Use session variables for interactive queries. Use script variables in scripts, stored procedures, and tasks.

## Prepare Sample Data

```sql
CREATE DATABASE IF NOT EXISTS demo;
USE demo;

CREATE OR REPLACE TABLE orders (id INT, region STRING, amount INT, created_at DATE);

INSERT INTO orders VALUES
    (1, 'North', 120, today()),
    (2, 'North', 80,  today()),
    (3, 'South', 300, today() - 1);
```

## Scenario 1: Reuse Parameters in Interactive Queries

Put the filter values in session variables, and reference the variables in your queries. To change a filter, change only the variable.

```sql
SET VARIABLE region = 'North';
SET VARIABLE min_amount = 100;

SELECT * FROM orders WHERE region = $region AND amount > $min_amount;
```

To use the value of a variable as a table name or a column name, use `IDENTIFIER()`:

```sql
SET VARIABLE t = 'orders';
SELECT count(*) FROM IDENTIFIER($t);
```

## Scenario 2: Add Conditions in a Script

Write the script in `EXECUTE IMMEDIATE $$ ... $$`. In a SQL statement, including a subquery, put a colon before the variable name. In script code, such as an `IF` condition, do not add a colon:

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET min_amount := 100;
    LET big := (SELECT count(*) FROM orders WHERE amount > :min_amount); -- SQL: :min_amount
    IF big > 0 THEN                                                     -- Script code: big
        RETURN 'big orders: ' || big;
    END IF;
    RETURN 'no big orders';
END;
$$;
```

:::caution
Always prefix script variables with `:name` in SQL statements and subqueries so they never collide with column names. In a standalone SQL statement (`RETURN TABLE(SELECT ...)`), omitting the colon resolves a matching column name as the column (`WHERE region = region`); in a script-expression subquery (`LET x := (SELECT ...)`), a colliding bare name raises an ambiguity error.
:::

## Scenario 3: Put the Logic in a Stored Procedure

The parameters of a stored procedure are script variables. In SQL, put a colon before them too:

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

## Scenario 4: Check Data on a Schedule with a Task

:::note
Tasks and notifications work out of the box only in Databend Cloud.
:::

To run a script on a schedule, put it in a task. The next task runs every hour. If `orders` has no rows for the current day, the task sends a notification:

```sql
CREATE OR REPLACE TASK check_orders
    WAREHOUSE = 'etl_wh'
    SCHEDULE = 60 MINUTE
AS
EXECUTE IMMEDIATE $$
BEGIN
    LET today_cnt := (SELECT count(*) FROM demo.orders WHERE created_at = today());
    IF today_cnt = 0 THEN
        SELECT * FROM send_notification('feishu_alerts', 'No orders today');
    END IF;
END;
$$;
```

:::tip
In a task, use database-qualified table names, such as `demo.orders`. A task runs in a new session, and its current database is `default`. If a table name has no database name, Databend looks for the table in the `default` database.
:::

Before you use `send_notification`, create a notification integration. See [Sending Notifications from SQL](/guides/cloud/administration/notifications). In a script, use `SELECT * FROM send_notification(...)`. Do not use `CALL`.

## Scenario 5: Dynamic Table Names and Dynamic SQL

If a table name comes from a variable, use `IDENTIFIER(:t)`:

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET t := 'orders';
    RETURN TABLE(SELECT count(*) AS c FROM IDENTIFIER(:t));
END;
$$;
```

If you build the full statement at runtime, put the statement in a variable. Then run it with `EXECUTE IMMEDIATE :q`:

```sql
EXECUTE IMMEDIATE $$
BEGIN
    LET q := 'SELECT region, sum(amount) AS total FROM orders GROUP BY region';
    LET rs RESULTSET := EXECUTE IMMEDIATE :q;
    RETURN TABLE(rs);
END;
$$;
```

Validate external input before you put it in SQL text. This prevents unintended statements.

## Troubleshooting

- **Error `column x doesn't exist`, and `x` is a script variable**: The SQL statement has no colon before the variable. Change it to `:x`. See [Referencing Variables in SQL Statements](/sql/stored-procedure-scripting#referencing-variables-in-sql-statements).
- **A session variable is `NULL`**: The variable is not defined, or its name is incorrect. Databend does not return an error for an undefined session variable.
- **A `SELECT` in a script returns no result**: A script does not return the result of a standalone `SELECT`. To see a value, use `RETURN TABLE(SELECT ...)`.
- **`CALL system$...` in a script returns error 1002**: Scripts do not support `CALL system$<function>(...)`. Use `SELECT * FROM <function>(...)`.
