---
title: ALTER CLUSTER KEY
sidebar_position: 3
---

Changes the cluster key for a table.

See also:
[DROP CLUSTER KEY](./dml-drop-cluster-key.md)

## Syntax

```sql
ALTER TABLE [ IF EXISTS ] <name> CLUSTER BY [ LINEAR | HILBERT ] ( <expr1> [ , <expr2> ... ] )
```

`LINEAR` is the default ordering. `HILBERT` uses a 2D Hilbert curve and requires exactly 2 columns or expressions.

## Examples

```sql
-- Create table
CREATE TABLE IF NOT EXISTS playground(a int, b int);

-- Add cluster key by columns
ALTER TABLE playground CLUSTER BY(b,a);

INSERT INTO playground VALUES(0,3),(1,1);
INSERT INTO playground VALUES(1,3),(2,1);
INSERT INTO playground VALUES(4,4);

SELECT * FROM playground ORDER BY b,a;
SELECT * FROM clustering_information('db1','playground');

-- Delete cluster key
ALTER TABLE playground DROP CLUSTER KEY;

-- Add cluster key by deterministic expressions
ALTER TABLE playground CLUSTER BY (a + b);
```