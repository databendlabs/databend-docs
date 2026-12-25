---
title: GROUP BY
---

The `GROUP BY` clause groups rows that share the same values in one or more expressions so you can run aggregate functions on each group. Databend supports standard `GROUP BY`, `GROUP BY ALL`, `ROLLUP`, `CUBE`, and `GROUPING SETS`.

To filter grouped results, use the [`HAVING` clause](01-query-select.md#having-clause).

## Syntax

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

## Sample Data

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

## Examples

### GROUP BY

Groups rows by one or more columns, aliases, or 1-based positions from the `SELECT` list:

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

Automatically groups by every non-aggregate expression in the `SELECT` list:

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

Generates hierarchical subtotals from left to right and a grand total row:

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

Generates subtotals for all combinations of the specified columns, including the grand total:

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

Computes only the grouping combinations that you specify explicitly. Use `()` for the grand total:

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
