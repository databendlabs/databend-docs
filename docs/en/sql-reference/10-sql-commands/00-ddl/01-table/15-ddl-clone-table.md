---
title: CREATE TABLE ... CLONE
sidebar_label: CREATE TABLE ... CLONE
sidebar_position: 2
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import DetailsWrap from '@site/src/components/DetailsWrap';

<FunctionDescription description="Introduced or updated: v1.2.953"/>

Creates an independent, zero-copy table that shares immutable data files with a source table. Cloning finishes in metadata time and uses no extra storage until either table receives new writes.

Use it for **safe change verification (including AI agent workflows)**, **staging with atomic `SWAP WITH`**, **schema and performance testing**, and **non-destructive recovery**.

:::caution[Experimental: disabled by default]
Enable `enable_experimental_clone_table = 1` only after all query, Meta, and maintenance nodes run `v1.2.953` or later. Mixed-version deployments do not guarantee data safety. Disabling this setting later does not affect existing clones or clone-aware garbage collection.
:::

## Syntax

```sql
SET enable_experimental_clone_table = 1; -- Or SET GLOBAL after upgrading all nodes

CREATE [ OR REPLACE ] TABLE [ IF NOT EXISTS ] [ <database>. ]<target>
CLONE [ <database>. ]<source>
[ AT (
    SNAPSHOT => <snapshot_id_expr>
  | TIMESTAMP => <timestamp_expr>
  | OFFSET => <offset_seconds_expr>
  | TAG => <tag_name>
) ];
```

- `OR REPLACE` and `IF NOT EXISTS` are mutually exclusive.
- Omit `AT` to clone the current state. `STREAM` and `BEFORE` are not supported.
- `OFFSET` takes `0` or negative seconds relative to binding time (for example, `-3600` for 1 hour ago). `TAG` takes an identifier, not a string literal.

## Examples

### 1. Isolated Sandbox (Verify Changes Without Touching Production)

```sql
SET enable_experimental_clone_table = 1;

-- Clone into an isolated database (zero data copy)
CREATE DATABASE IF NOT EXISTS sandbox;
CREATE OR REPLACE TABLE sandbox.orders CLONE prod.orders;

-- Modify and verify only on the clone
UPDATE sandbox.orders SET status = 'cancelled' WHERE order_id = 101;
SELECT count(*) FROM sandbox.orders WHERE status = 'cancelled';

-- Reset the clone for another run, or clean up
CREATE OR REPLACE TABLE sandbox.orders CLONE prod.orders;
-- DROP DATABASE sandbox;
```

### 2. Stage and Promote Atomically (`SWAP WITH`)

```sql
USE prod;

CREATE OR REPLACE TABLE orders_staging CLONE orders;
DELETE FROM orders_staging WHERE status = 'pending';

-- Promote atomically after verification (swap again to roll back)
ALTER TABLE orders SWAP WITH orders_staging;
DROP TABLE orders_staging;
```

Requires the same database and ownership of both tables. Swapping invalidates materialized views that reference either table. See [Swap Tables](90-alter-table.md#swap-tables).

### 3. Non-Destructive Recovery (`AT`)

```sql
-- Clone state from 1 hour ago without rolling back the live table
CREATE OR REPLACE TABLE sandbox.orders_1h_ago
CLONE prod.orders AT (OFFSET => -3600);

-- Or clone a specific snapshot ID from fuse_snapshot('prod', 'orders')
CREATE OR REPLACE TABLE sandbox.orders_snapshot
CLONE prod.orders AT (SNAPSHOT => '<snapshot_id>');

-- Inspect missing rows before restoring them to prod.orders
SELECT h.*
FROM sandbox.orders_1h_ago h
WHERE NOT EXISTS (SELECT 1 FROM prod.orders p WHERE p.order_id = h.order_id);
```

## Inherited vs. Independent

| Aspect | Behavior |
|--------|----------|
| Data files | Shared at creation (zero copy). New writes use each table's own storage prefix. |
| Schema and options | Inherits columns (including computed columns), clustering, partitioning, indexes, constraints, TTL, and `TRANSIENT`. |
| Security policies | Inherits masking and row access policies independently. Rejects legacy name-based policies. |
| Ownership and grants | Owned by the caller. Source grants are **not** copied. |
| Materialized views | **Not** copied. Source materialized views do not track the clone. |
| History and lifecycle | Starts a fresh snapshot root. Dropping the source does not affect existing clones. |

## Limits

- **Privileges**: Needs `CREATE` on the target database and `SELECT` on the source table.
- **Scope and source**: Same tenant and catalog (cross-database works in the default catalog). Supports managed Fuse tables only, including empty tables, clones of clones, and managed transient tables. Excludes external, attached, read-only, and temporary tables.
- **Clauses and storage**: Do not add column definitions, `ENGINE`, `LOCATION`, `PARTITION BY`, `CLUSTER BY`, table options, `PROPERTIES`, `TTL`, `AS SELECT`, `TRANSIENT`, or `TEMPORARY`. The clone uses the source table's managed storage.
- **Historical `AT` clones**: Uses the snapshot's schema, clustering, and data. Current constraints and security policies must remain compatible. Missing, expired, or below-LVT points fail rather than creating an empty clone.

<DetailsWrap>

<details>
<summary>Retention, LVT, and Garbage Collection</summary>

Clone-aware `VACUUM`, purge operations, and dropped-table cleanup protect shared files still referenced by clones. Do not delete shared objects directly in object storage.

- **LVT boundary**: Historical `CLONE` and [FLASHBACK TABLE](70-flashback-table.md) enforce the least visible time (LVT) boundary on every clone-group member, including the source table. A [snapshot tag](../21-table-versioning/01-create-snapshot-tag.md) does not bypass LVT, even when tagged data remains readable.
- **Concurrent zero-retention `VACUUM`**: Joining a clone group enables an LVT fence on source writes. Concurrent zero-retention `VACUUM` can reject long-running writes with `TableSnapshotExpired`.
- **Dropped ancestor storage**: Dropped-table cleanup conservatively retains a dropped ancestor table's directory while descendant clone bindings exist. Space might not be reclaimed even after descendants stop referencing those files.

</details>

</DetailsWrap>

See also: [VACUUM TABLE](../../50-administration-cmds/09-vacuum-table.md) · [FLASHBACK TABLE](70-flashback-table.md) · [Swap Tables](90-alter-table.md#swap-tables) · [FUSE_SNAPSHOT](../../../20-sql-functions/16-system-functions/fuse_snapshot.md) · [AT Clause](../../20-query-syntax/03-query-at.md)
