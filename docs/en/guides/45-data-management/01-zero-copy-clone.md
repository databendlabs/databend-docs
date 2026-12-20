---
title: Zero-Copy Clone
sidebar_label: Zero-Copy Clone
---

[`CREATE TABLE ... CLONE`](/sql/sql-commands/ddl/table/ddl-clone-table) creates an independent writable Fuse table in under a second by referencing the source table's immutable Parquet blocks—requiring **zero data copying** and zero extra storage until rows are modified.

## 1. Safe Mutation & Atomic Promotion Workflow

Use `CLONE` to isolate AI agent scripts, backfills, or `ALTER TABLE` changes against real production data before promoting atomically with [`ALTER TABLE ... SWAP WITH`](/sql/sql-commands/ddl/table/alter-table):

```sql
-- 1. Fork the live production table (completes in <1s regardless of table size)
CREATE TABLE orders_sandbox CLONE orders;

-- 2. Run and verify mutations on the isolated clone
DELETE FROM orders_sandbox WHERE status = 'duplicate';
UPDATE orders_sandbox SET amount = amount * 0.9 WHERE promo_code = 'VIP10';
SELECT COUNT(*), SUM(amount) FROM orders_sandbox;

-- 3. Promote atomically via metadata pointer swap (or DROP TABLE orders_sandbox to discard)
ALTER TABLE orders SWAP WITH orders_sandbox;
DROP TABLE orders_sandbox;
```

## 2. Clone a Historical Snapshot (`AT`)

Combine `CLONE` with Time Travel (`OFFSET`, `TIMESTAMP`, `SNAPSHOT`, or `TAG`) to fork a table as it existed before an incident without disrupting ongoing writes on the live table:

```sql
-- Clone the table state from 10 minutes ago
CREATE TABLE orders_before_deploy CLONE orders AT (OFFSET => -600);

-- Or clone a specific snapshot ID from fuse_snapshot('db', 'orders')
CREATE TABLE orders_audit CLONE orders
  AT (SNAPSHOT => '01963ce9cc29735b87886a08d3ca7e2f');
```

## 3. Policy Inheritance & Copy-on-Write Behavior

- **Copy-on-write isolation**: Subsequent `INSERT`, `UPDATE`, `DELETE`, or `ALTER` operations on either the source or the clone write new Parquet blocks independently without affecting the other table.
- **Security policy inheritance**: Column [Masking Policies](/guides/security/masking-policy) and [Row Access Policies](/guides/security/row-access-policy) bound to the source table are automatically inherited by cloned tables so sensitive data stays protected in sandboxes.
