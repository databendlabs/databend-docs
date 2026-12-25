---
title: GROUP BY
---

`GROUP BY` 子句按一个或多个表达式将相同值的行归为一组，以便对每组执行聚合计算。Databend 支持标准 `GROUP BY`、`GROUP BY ALL`、`ROLLUP`、`CUBE` 和 `GROUPING SETS`。

如需对分组后的结果进行过滤，请参阅 [`HAVING` 子句](01-query-select.md#having-子句)。

## 语法

```sql
SELECT <select_list>
FROM <table_name>
GROUP BY {
    <expr> [ , ... ]
  | ALL
  | ROLLUP ( <expr> [ , ... ] )
  | CUBE ( <expr> [ , ... ] )
  | GROUPING SETS ( ( [ <expr> [ , ... ] ] ) [ , ... ] )
}
```

## 示例数据

```sql
CREATE TABLE sales (
    region VARCHAR,
    product VARCHAR,
    amount INT
);

INSERT INTO sales VALUES
    ('East', 'Book', 100),
    ('East', 'Pen',  50),
    ('West', 'Book', 200),
    ('West', 'Pen',  80);
```

## 示例

### GROUP BY

按一个或多个列、列别名或 `SELECT` 列表中的位置序号（从 1 开始）分组：

```sql
SELECT region, SUM(amount) AS total
FROM sales
GROUP BY region
ORDER BY region;

+--------+-------+
| region | total |
+--------+-------+
| East   |   150 |
| West   |   280 |
+--------+-------+
```

### GROUP BY ALL

自动按 `SELECT` 列表中的所有非聚合表达式分组：

```sql
SELECT region, product, SUM(amount) AS total
FROM sales
GROUP BY ALL
ORDER BY region, product;

+--------+---------+-------+
| region | product | total |
+--------+---------+-------+
| East   | Book    |   100 |
| East   | Pen     |    50 |
| West   | Book    |   200 |
| West   | Pen     |    80 |
+--------+---------+-------+
```

### ROLLUP

按列顺序从左到右生成层级小计，以及一行总计：

```sql
SELECT region, product, SUM(amount) AS total
FROM sales
GROUP BY ROLLUP (region, product)
ORDER BY region, product;

+--------+---------+-------+
| region | product | total |
+--------+---------+-------+
| East   | Book    |   100 |
| East   | Pen     |    50 |
| East   | NULL    |   150 |
| West   | Book    |   200 |
| West   | Pen     |    80 |
| West   | NULL    |   280 |
| NULL   | NULL    |   430 |
+--------+---------+-------+
```

### CUBE

为指定列的所有组合生成小计与总计：

```sql
SELECT region, product, SUM(amount) AS total
FROM sales
GROUP BY CUBE (region, product)
ORDER BY region, product;

+--------+---------+-------+
| region | product | total |
+--------+---------+-------+
| East   | Book    |   100 |
| East   | Pen     |    50 |
| East   | NULL    |   150 |
| West   | Book    |   200 |
| West   | Pen     |    80 |
| West   | NULL    |   280 |
| NULL   | Book    |   300 |
| NULL   | Pen     |   130 |
| NULL   | NULL    |   430 |
+--------+---------+-------+
```

### GROUPING SETS

仅计算你显式列出的分组组合。使用 `()` 表示总计：

```sql
SELECT region, product, SUM(amount) AS total
FROM sales
GROUP BY GROUPING SETS ((region), (product), ())
ORDER BY region, product;

+--------+---------+-------+
| region | product | total |
+--------+---------+-------+
| East   | NULL    |   150 |
| West   | NULL    |   280 |
| NULL   | Book    |   300 |
| NULL   | Pen     |   130 |
| NULL   | NULL    |   430 |
+--------+---------+-------+
```
