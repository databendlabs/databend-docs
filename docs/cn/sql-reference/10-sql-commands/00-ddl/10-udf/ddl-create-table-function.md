---
title: CREATE TABLE FUNCTION
sidebar_position: 3
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="引入或更新于：v1.2.799"/>

创建返回结果集的用户定义表函数（UDTF）。你可以使用 SQL 编写表函数，也可以通过 Arrow Flight 实现外部语言表函数。

### 支持语言

- **SQL**：使用 `AS $$ <sql_statement> $$` 定义的内联 SQL 查询（见下文）。
- **外部语言**：通过 Arrow Flight 提供服务的远程表函数（例如 Python），参见[外部函数](../11-external-function/ddl-create-function.md)。

## 语法

```sql
CREATE [ OR REPLACE ] FUNCTION [ IF NOT EXISTS ] <function_name> 
    ( [<parameter_list>] ) 
    RETURNS TABLE ( <column_definition_list> ) 
    AS $$ <sql_statement> $$
```

其中：
- `<parameter_list>`：可选的逗号分隔输入参数及其类型列表（例如 `x INT, name VARCHAR`）
- `<column_definition_list>`：函数返回的列名及其类型的逗号分隔列表
- `<sql_statement>`：定义函数逻辑的 SQL 查询

## 统一函数语法

Databend 对标量函数和表函数使用统一的 `$$` 语法：

| 函数类型 | 返回 | 用法 |
|---------------|---------|-------|
| **标量函数** | 单个值 | `RETURNS <type>` + `AS $$ <expression> $$` |
| **表函数** | 结果集 | `RETURNS TABLE(...)` + `AS $$ <query> $$` |

这种一致性使得语法易于理解，也方便用户在不同类型的函数之间进行切换。

## 示例

### 基础表函数

```sql
-- 创建示例表
CREATE OR REPLACE TABLE employees (
    id INT, 
    name VARCHAR(100), 
    department VARCHAR(100),
    salary DECIMAL(10,2)
);

INSERT INTO employees VALUES 
    (1, 'John', 'Engineering', 75000), 
    (2, 'Jane', 'Marketing', 65000),
    (3, 'Bob', 'Engineering', 80000),
    (4, 'Alice', 'Marketing', 70000);

-- 创建一个简单的表函数来获取所有员工信息
CREATE OR REPLACE FUNCTION get_all_employees() 
RETURNS TABLE (id INT, name VARCHAR(100), department VARCHAR(100), salary DECIMAL(10,2))
AS $$ SELECT id, name, department, salary FROM employees $$;

-- 测试函数
SELECT * FROM get_all_employees();
```

### 参数化表函数

```sql
-- 创建一个按部门筛选员工的表函数
CREATE OR REPLACE FUNCTION get_employees_by_dept(dept_name VARCHAR)
RETURNS TABLE (id INT, name VARCHAR(100), department VARCHAR(100), salary DECIMAL(10,2))
AS $$ SELECT id, name, department, salary FROM employees WHERE department = dept_name $$;

-- 使用参数化表函数
SELECT * FROM get_employees_by_dept('Engineering');
```

### 复杂表函数

```sql
-- 创建一个用于聚合数据的表函数
CREATE OR REPLACE FUNCTION get_department_stats()
RETURNS TABLE (department VARCHAR(100), employee_count INT, avg_salary DECIMAL(10,2))
AS $$ SELECT department, COUNT(*) as employee_count, AVG(salary) as avg_salary FROM employees GROUP BY department $$;

-- 使用复杂表函数
SELECT * FROM get_department_stats();
```
