---
title: ALTER TABLE
sidebar_position: 4
slug: /sql-commands/ddl/table/alter-table
---
 
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.979"/>

import EEFeature from '@site/src/components/EEFeature';

Use `ALTER TABLE` to modify the structure and properties of an existing table, including its columns, comment, storage options, external connection, or even swapping metadata with another table. The subsections below cover each supported capability.

## Column Operations

<EEFeature featureName='MASKING POLICY'/>

Modify a table by adding, converting, renaming, changing, or removing columns.

### Syntax

```sql
-- Add a column to the end of the table
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
ADD [ COLUMN ] <column_name> <data_type> [ NOT NULL | NULL ] [ DEFAULT <constant_value> ]

-- Add a column to a specified position
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
ADD [ COLUMN ] <column_name> <data_type> [ NOT NULL | NULL ] [ DEFAULT <constant_value> ] [ FIRST | AFTER <column_name> ]

-- Add a computed column (STORED or VIRTUAL)
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
ADD [ COLUMN ] [ IF NOT EXISTS ] <column_name> <data_type> [ NOT NULL | NULL ]
    [ GENERATED ALWAYS ] AS (<expr>) { STORED | VIRTUAL } [ FIRST | AFTER <column_name> ]

-- Convert a stored computed column to a regular column
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
MODIFY [ COLUMN ] <column_name> DROP STORED

-- Rename a column
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
RENAME [ COLUMN ] <column_name> TO <new_column_name>

-- Change data type
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
MODIFY [ COLUMN ] <column_name> <new_data_type> [ DEFAULT <constant_value> ]
       [ , [ COLUMN ] <column_name> <new_data_type> [ DEFAULT <constant_value> ] ]
       ...

-- Change comment
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
MODIFY [ COLUMN ] <column_name> [ COMMENT '<comment>' ]
[ , [ COLUMN ] <column_name> [ COMMENT '<comment>' ] ]
...
    
-- Set / Unset masking policy for a column
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
MODIFY [ COLUMN ] <column_name> SET MASKING POLICY <policy_name>
       [ USING ( <column_reference> [ , <column_reference> ... ] ) ]
       [ OPTIONS ( where_use_unmasked_value = <boolean> ) ]

ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
MODIFY [ COLUMN ] <column_name> UNSET MASKING POLICY

-- Remove a column
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
DROP [ COLUMN ] <column_name>
```

:::note
- Only a constant value can be accepted as a default value when adding or modifying a column. If a non-constant expression is used, an error will occur.
- Computed columns (`STORED` and `VIRTUAL`) require Databend Enterprise (`COMPUTED COLUMN`), must follow [Persisted Expression Restrictions](10-ddl-create-table.md#persisted-expression-restrictions), and cannot reference columns protected by a masking policy.
- When you change the data type of a table's columns, there's a risk of conversion errors. For example, if you try to convert a column with text (String) to numbers (Float), it might cause problems.
- When you set a masking policy for a column, make sure that the data type (refer to the parameter *arg_type_to_mask* in the syntax of [CREATE MASKING POLICY](../12-mask-policy/create-mask-policy.md)) defined in the policy matches the column.
- Use the optional `USING` clause when the policy definition expects additional parameters. List the column mapped to each policy argument in order; the first argument always represents the column being masked.
- If you include `USING`, provide at least the masked column plus any additional columns needed by the policy. The first identifier in `USING (...)` must match the column being modified.
- Masking policies can only be attached to regular tables. Views, streams, and temporary tables do not allow `SET MASKING POLICY`.
- A column can belong to at most one security policy (masking or row-level). Remove the existing policy before attaching a new one.
- Attaching, detaching, describing, or dropping a masking policy requires the global `APPLY MASKING POLICY` privilege or APPLY/OWNERSHIP on the specific masking policy.
- Adding or removing a row access policy requires `ALTER` on the target table plus the global `APPLY ROW ACCESS POLICY` privilege or APPLY/OWNERSHIP on that policy. Describing or dropping a policy requires the same policy privilege.
:::

:::caution
You must `ALTER TABLE ... MODIFY COLUMN <col> UNSET MASKING POLICY` before changing the column definition or dropping the column; otherwise the statement fails because the column is still protected by a security policy.
:::

### Stored Computed Columns

On default Parquet Fuse tables (row-oriented segments), `ADD COLUMN ... AS (<expr>) STORED` is an **instant, metadata-only (`0`-IO)** operation: queries work immediately via read-time fallback on historical blocks, new writes persist the column directly, [`REFRESH STORED COLUMN`](../07-stored-column/refresh-stored-column.md) backfills historical blocks into sidecar files without rewriting base Parquet files, and `MODIFY COLUMN <col> DROP STORED` converts a fully materialized column into a regular writable column. See [ALTER STORED COLUMN](../07-stored-column/alter-stored-column.md) for full rules, preconditions, and examples.

### Masking Policy WHERE Option

Since v1.2.956, `OPTIONS (where_use_unmasked_value = true)` allows the bound column's original values in eligible `SELECT WHERE` expressions. The default is `false`. Use an unquoted Boolean literal, `true` or `false`.

This authorization belongs to the column binding, not the policy definition, role, or session. It affects all readers of that binding. Selected values remain masked. Other expression contexts, including `JOIN ON`, `GROUP BY`, `HAVING`, and `ORDER BY`, remain masked.

:::caution
Readers can infer original values from predicate matches or row counts. Enable this option only when that disclosure is acceptable.
:::

To update the option, use the same policy and the same `USING` columns as the existing binding. Put `OPTIONS` after `USING`, if present. Use `UNSET MASKING POLICY` before changing the policy or its argument columns.

Setting `false`, repeating `SET MASKING POLICY` without `OPTIONS`, or unsetting the policy clears the option. The usual table and policy privileges still apply.

See [Filter on Original Values in SELECT WHERE](/guides/security/masking-policy#filter-on-original-values-in-select-where) for examples, alias/subquery scope, and mixed-version deployment limits.

### Examples

#### Example 1: Adding, Renaming, and Removing a Column

This example illustrates the creation of a table called "default.users" with columns 'username', 'email', and 'age'. It showcases the addition of columns 'id' and 'middle_name' with various constraints. The example also demonstrates the renaming and subsequent removal of the "age" column.

```sql
-- Create a table
CREATE TABLE default.users (
  username VARCHAR(50) NOT NULL,
  email VARCHAR(255),
  age INT
);

-- Add a column to the end of the table
ALTER TABLE default.users
ADD COLUMN business_email VARCHAR(255) NOT NULL DEFAULT 'example@example.com';

DESC default.users;

Field         |Type   |Null|Default              |Extra|
--------------+-------+----+---------------------+-----+
username      |VARCHAR|NO  |''                   |     |
email         |VARCHAR|YES |NULL                 |     |
age           |INT    |YES |NULL                 |     |
business_email|VARCHAR|NO  |'example@example.com'|     |

-- Add a column to the beginning of the table
ALTER TABLE default.users
ADD COLUMN id int NOT NULL FIRST;

DESC default.users;

Field         |Type   |Null|Default              |Extra|
--------------+-------+----+---------------------+-----+
id            |INT    |NO  |0                    |     |
username      |VARCHAR|NO  |''                   |     |
email         |VARCHAR|YES |NULL                 |     |
age           |INT    |YES |NULL                 |     |
business_email|VARCHAR|NO  |'example@example.com'|     |

-- Add a column after the column 'username'
ALTER TABLE default.users
ADD COLUMN middle_name VARCHAR(50) NULL AFTER username;

DESC default.users;

Field         |Type   |Null|Default              |Extra|
--------------+-------+----+---------------------+-----+
id            |INT    |NO  |0                    |     |
username      |VARCHAR|NO  |''                   |     |
middle_name   |VARCHAR|YES |NULL                 |     |
email         |VARCHAR|YES |NULL                 |     |
age           |INT    |YES |NULL                 |     |
business_email|VARCHAR|NO  |'example@example.com'|     |

-- Rename a column
ALTER TABLE default.users
RENAME COLUMN age TO new_age;

DESC default.users;

Field         |Type   |Null|Default              |Extra|
--------------+-------+----+---------------------+-----+
id            |INT    |NO  |0                    |     |
username      |VARCHAR|NO  |''                   |     |
middle_name   |VARCHAR|YES |NULL                 |     |
email         |VARCHAR|YES |NULL                 |     |
new_age       |INT    |YES |NULL                 |     |
business_email|VARCHAR|NO  |'example@example.com'|     |

-- Remove a column
ALTER TABLE default.users
DROP COLUMN new_age;

DESC default.users;

Field         |Type   |Null|Default              |Extra|
--------------+-------+----+---------------------+-----+
id            |INT    |NO  |0                    |     |
username      |VARCHAR|NO  |''                   |     |
middle_name   |VARCHAR|YES |NULL                 |     |
email         |VARCHAR|YES |NULL                 |     |
```

#### Example 2: Modify Columns and Masking Policies

```sql
-- Change column types and defaults
ALTER TABLE users
MODIFY COLUMN age BIGINT DEFAULT 18,
       COLUMN email VARCHAR(320) DEFAULT '';

-- Add masking policy that expects extra arguments
ALTER TABLE users
MODIFY COLUMN email SET MASKING POLICY pii_email USING (email, username);

-- To drop or alter the column, remove the policy first
ALTER TABLE users
MODIFY COLUMN email UNSET MASKING POLICY;
```

## Row Access Policy Operations

<EEFeature featureName='ROW ACCESS POLICY'/>

Attach or detach a row access policy for a table. A row access policy filters rows at query time and during DML target-row matching.

### Syntax

```sql
-- Add a row access policy to a table
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
ADD ROW ACCESS POLICY <policy_name> ON ( <column_name> [ , <column_name> ... ] )

-- Drop a specific row access policy from a table
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
DROP ROW ACCESS POLICY <policy_name>

-- Drop all row access policies from a table
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
DROP ALL ROW ACCESS POLICIES
```

:::note
- Row access policy is currently experimental. Enable it with `SET enable_experimental_row_access_policy = 1` or `SET GLOBAL enable_experimental_row_access_policy = 1`.
- A table can have at most one row access policy at a time.
- The columns in `ON (...)` bind to the policy arguments by position. The number of columns and their data types must match the policy signature.
- Row access policies can only be attached to regular tables. Views, streams, and temporary tables do not allow `ADD ROW ACCESS POLICY`.
- A column can belong to at most one security policy, either masking or row access.
- Adding or removing a row access policy requires `ALTER` on the target table plus the global `APPLY ROW ACCESS POLICY` privilege or APPLY/OWNERSHIP on that policy. Describing or dropping a policy requires the same policy privilege.
:::

:::caution
You must detach the row access policy before changing or dropping a protected column. Otherwise the statement fails because the column is still referenced by a security policy.
:::

### Example

```sql
SET enable_experimental_row_access_policy = 1;

CREATE TABLE employees(id INT, name STRING, department STRING);

CREATE ROW ACCESS POLICY rap_engineering
AS (dept STRING)
RETURNS BOOLEAN -> dept = 'Engineering';

ALTER TABLE employees
ADD ROW ACCESS POLICY rap_engineering ON (department);

ALTER TABLE employees
DROP ROW ACCESS POLICY rap_engineering;
```

## Table Comment

Modifies the comment of a table. If the table does not have a comment yet, this command adds the specified comment to the table.

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> 
COMMENT = '<comment>'
```

### Examples

```sql
-- Create a table with a comment
CREATE TABLE t(id INT) COMMENT ='original-comment';

SHOW CREATE TABLE t;

┌──────────────────────────────────────────────────────────────────────────────────────┐
│  Table │                                 Create Table                                │
├────────┼─────────────────────────────────────────────────────────────────────────────┤
│ t      │ CREATE TABLE t (\n  id INT NULL\n) ENGINE=FUSE COMMENT = 'original-comment' │
└──────────────────────────────────────────────────────────────────────────────────────┘

-- Modify the comment
ALTER TABLE t COMMENT = 'new-comment';

SHOW CREATE TABLE t;

┌─────────────────────────────────────────────────────────────────────────────────┐
│  Table │                              Create Table                              │
├────────┼────────────────────────────────────────────────────────────────────────┤
│ t      │ CREATE TABLE t (\n  id INT NULL\n) ENGINE=FUSE COMMENT = 'new-comment' │
└─────────────────────────────────────────────────────────────────────────────────┘
```

```sql
-- Create a table without comment
CREATE TABLE t(id INT);

-- Add a comment later
ALTER TABLE t COMMENT = 'new-comment';
```

## Partitioning a Fuse Table

Adds a physical partition key to an existing Fuse table.

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
PARTITION BY ( <expr> [ , <expr> ... ] )
```

### Usage Notes

- Each partition expression must be deterministic and reference exactly one source column.
- Changes only the table definition. Existing data is not redistributed; data written afterwards is partitioned.
- Run it on an empty table. On a table with data, `UPDATE`, `DELETE`, and `MERGE INTO` on existing rows fail until the table is rewritten. See [Adding a Partition Key to an Existing Table](/guides/query/acceleration/partition-by#add-partition-key-to-existing-table).
- Repeating the same definition does nothing. A different definition fails; run `DROP PARTITION KEY` first.
- Columns referenced by the partition key cannot be dropped or have their data types changed. Renaming a referenced column updates the partition expression.
- `IF EXISTS` suppresses the error when the catalog, database, or table does not exist.
- This operation is supported only for Fuse Engine tables.

### Example

```sql
CREATE TABLE events (
    event_id   BIGINT,
    event_time TIMESTAMP,
    payload    VARIANT
);

-- Existing data is left in its current layout.
ALTER TABLE events
PARTITION BY (DATE_TRUNC(day, event_time));

-- New writes use daily physical partitions.
INSERT INTO events VALUES
    (1, '2026-07-08 10:00:00', PARSE_JSON('{"type":"login"}'));
```

For key selection, hash partitioning, and query-pruning examples, see [Partitioning Fuse Tables](/guides/query/acceleration/partition-by).

## Removing the Partition Key

Removes the partition key from a Fuse table.

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
DROP PARTITION KEY
```

### Usage Notes

- Metadata-only: existing data is not rewritten.
- Partition pruning stops for existing blocks; later writes are not partitioned.
- `WRITE_DISTRIBUTION_MODE` is reset to `'none'`.
- A partition key can be added again with `ALTER TABLE ... PARTITION BY`.

### Example

```sql
ALTER TABLE events DROP PARTITION KEY;
```

## Row-Level TTL

Since v1.2.953, `MATERIALIZE TTL` deletes expired rows using the table's stored TTL definition. `SET TTL` replaces or adds the definition. `REMOVE TTL` removes it. Changing the definition does not itself delete rows. All three operations require `ALTER` on the table.

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
SET TTL <time_column> [ + INTERVAL <nonnegative_integer> <unit> ]

ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> REMOVE TTL

ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name> MATERIALIZE TTL
```

See [CREATE TABLE: Row-Level TTL](10-ddl-create-table.md#row-level-ttl) for supported column types, interval units, and expression restrictions.

### Cleanup Behavior

`MATERIALIZE TTL` runs a synchronous deletion. It keeps the TTL definition unchanged. Defining TTL does not create a scheduled cleanup job or make expired rows invisible to ordinary queries.

Let `cutoff` be the current time captured for this command. Cleanup uses these comparisons:

| Stored definition | Row deletion condition |
|-------------------|------------------------|
| `TTL time_column` | `CAST(time_column AS TIMESTAMP) <= cutoff` |
| `TTL time_column + INTERVAL n unit` | `CAST(time_column AS TIMESTAMP) < cutoff - INTERVAL n unit` |

The retention form uses a strict comparison. It subtracts the interval from the cutoff before comparison. Do not replace it with `time_column + interval <= cutoff`; calendar boundaries can produce different results. Time conversion and interval arithmetic follow the SQL time-zone rules. Rows with `NULL` time values are not deleted.

:::caution[TTL cleanup uses stored data, not query-visible data]
The command requires `ALTER` on the table. It evaluates original stored values and deletes all expired rows, including rows hidden by a row access policy. Column masking does not change which rows expire. A masked SELECT is not a reliable preview of the deletion. Review the TTL definition before running cleanup.
:::

### Example

```sql
CREATE TABLE ttl_events (id INT, expires TIMESTAMP) TTL expires;

INSERT INTO ttl_events VALUES
  (1, '2000-01-01 00:00:00'),
  (2, '2099-01-01 00:00:00'),
  (3, NULL);

ALTER TABLE ttl_events MATERIALIZE TTL;

SELECT id FROM ttl_events ORDER BY id;
-- 2
-- 3

ALTER TABLE ttl_events SET TTL expires + INTERVAL 1 DAY;
SHOW CREATE TABLE ttl_events;

ALTER TABLE ttl_events REMOVE TTL;
```

The sample result assumes that the command runs after 2000-01-01 and before 2099-01-01.

### Limits and Schema Changes

- Only persistent Fuse tables support TTL. Temporary and transient tables are not supported.
- `MATERIALIZE TTL` requires an existing TTL definition. It fails if the table has no definition. `IF EXISTS` skips a missing table, not a missing TTL definition.
- `MATERIALIZE TTL` cannot run inside an explicit transaction.
- `REMOVE TTL` is a no-op when the table has no TTL. It does not restore deleted rows.
- A column used by TTL cannot be dropped. A type change must keep the TTL valid. Renaming the column updates its name in the stored definition.
- If the TTL definition changes during a commit retry, cleanup fails with `TTL definition changed; retry MATERIALIZE TTL`. Review the new definition before retrying.

## Fuse Engine Options

<FunctionDescription description="Introduced or updated: v1.2.955"/>

Sets or unsets [Fuse Engine options](../../../00-sql-reference/30-table-engines/00-fuse.md#fuse-engine-options) for a table.

### Syntax

```sql
-- Set Fuse Engine options
ALTER TABLE [ <database_name>. ]<table_name> SET OPTIONS (<options>)

-- Unset Fuse Engine options, reverting them to their default values
ALTER TABLE [ <database_name>. ]<table_name> UNSET OPTIONS (<options>)
```

Only the following Fuse Engine options can be unset:

- `block_per_segment`
- `block_size_threshold`
- `data_retention_period_in_hours`
- `data_retention_num_snapshots_to_keep`
- `enable_schema_evolution`
- `row_avg_depth_threshold`
- `row_per_block`
- `row_per_page`
- `s3_storage_class`

`S3_STORAGE_CLASS` accepts `standard` or `intelligent_tiering` (case-insensitive) for non-temporary external S3 Fuse tables only. `SET OPTIONS` affects future writes; existing S3 objects do not change. `UNSET OPTIONS` removes the table-level setting without reapplying the database default. For the workflow and limits, see [External Tables](/guides/data-management/external-tables#s3-storage-class).

### Examples

```sql
CREATE TABLE fuse_table (a int);

SET hide_options_in_show_create_table=0;

-- Show current options
SHOW CREATE TABLE fuse_table;

-- Change Fuse options
ALTER TABLE fuse_table SET OPTIONS (block_per_segment = 500, data_retention_period_in_hours = 240);

-- Show updated options
SHOW CREATE TABLE fuse_table;
```

```sql
-- Limit snapshots and enable auto vacuum
CREATE OR REPLACE TABLE t(c INT);
ALTER TABLE t SET OPTIONS(data_retention_num_snapshots_to_keep = 1);
SET enable_auto_vacuum = 1;
INSERT INTO t VALUES(1);
INSERT INTO t VALUES(2);
INSERT INTO t VALUES(3);

-- Revert options to defaults
ALTER TABLE fuse_table UNSET OPTIONS (block_per_segment, data_retention_period_in_hours);
```

## External Table Connection

Updates the connection settings for an external table. Only credential-related fields (`access_key_id`, `secret_access_key`, `role_arn`) are applied when the command runs. Other properties such as `bucket`, `region`, or `root` remain unchanged.

### Syntax

```sql
ALTER TABLE [ <database_name>. ]<table_name> CONNECTION = ( connection_name = '<connection_name>' )
```

| Parameter | Description | Required |
|-----------|-------------|----------|
| connection_name | Name of the connection to be used for the external table. The connection must already exist in the system. | Yes |

This command is particularly useful when credentials need to be rotated or when IAM roles change. The specified connection must already exist before it can be used with this command.

**Security best practices**

When working with external tables, AWS IAM roles provide significant security advantages over access keys:

- No stored credentials: Eliminates the need to store access keys in your configuration
- Automatic rotation: Handles credential rotation automatically
- Fine-grained control: Allows for more precise access control

To use IAM roles with Databend Cloud, see [Authenticate with AWS IAM Role](/guides/cloud/security/iam-role).

### Examples

```sql
-- Create connections
CREATE CONNECTION external_table_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-access-key-id>'
    SECRET_ACCESS_KEY = '<your-secret-access-key>';

CREATE CONNECTION external_table_conn_new
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-new-access-key-id>'
    SECRET_ACCESS_KEY = '<your-new-secret-access-key>';

-- Create an external table using the first connection
CREATE OR REPLACE TABLE external_table_test (
    id INT,
    name VARCHAR,
    age INT
)
's3://testbucket/13_fuse_external_table/'
CONNECTION=(connection_name = 'external_table_conn');

-- Update to use the new connection
ALTER TABLE external_table_test CONNECTION=( connection_name = 'external_table_conn_new' );
```

```sql
-- Migrate to IAM role authentication
CREATE CONNECTION s3_access_key_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-access-key-id>'
    SECRET_ACCESS_KEY = '<your-secret-access-key>';

CREATE TABLE sales_data (
    order_id INT,
    product_name VARCHAR,
    quantity INT
)
's3://sales-bucket/data/'
CONNECTION=(connection_name = 's3_access_key_conn');

CREATE CONNECTION s3_role_conn
    STORAGE_TYPE = 's3'
    ROLE_ARN = 'arn:aws:iam::123456789012:role/databend-access';

ALTER TABLE sales_data CONNECTION=( connection_name = 's3_role_conn' );
```

## Snapshot Tag Operations

<FunctionDescription description="Introduced or updated: v1.2.891"/>

Creates or drops a named snapshot tag that references a specific FUSE table snapshot. Snapshot tags let you bookmark a point-in-time state of a table so you can query it later with the [AT](../../20-query-syntax/03-query-at.md) clause.

For full details, see:
- [CREATE SNAPSHOT TAG](../21-table-versioning/01-create-snapshot-tag.md)
- [DROP SNAPSHOT TAG](../21-table-versioning/02-drop-snapshot-tag.md)

:::note
Snapshot tags are different from [governance tags](#tag-operations). Snapshot tags bookmark a table snapshot for time travel, while governance tags attach key-value metadata to objects for classification.
:::

## Swap Tables

Swaps all table metadata and data between two tables atomically in a single transaction. This operation exchanges the table schemas, including all columns, constraints, and data, effectively making each table take on the identity of the other.

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] <source_table_name> SWAP WITH <target_table_name>
```

| Parameter            | Description                                    |
|----------------------|------------------------------------------------|
| `source_table_name`  | The name of the first table to swap            |
| `target_table_name`  | The name of the second table to swap with      |

### Usage Notes

- Only available for Fuse Engine tables. External tables, system tables, and other non-Fuse tables are not supported.
- Temporary tables cannot be swapped with permanent or transient tables.
- The current role must be the owner of both tables to perform the swap operation.
- Both tables must be in the same database. Cross-database swapping is not supported.
- The swap operation is atomic. Either both tables are swapped successfully, or neither is changed.
- All data and metadata are preserved during the swap. No data is lost or modified.

### Examples

```sql
-- Create two tables with different schemas
CREATE OR REPLACE TABLE t1(a1 INT, a2 VARCHAR, a3 DATE);
CREATE OR REPLACE TABLE t2(b1 VARCHAR);

-- Check table schemas before swap
DESC t1;
DESC t2;

-- Swap the tables
ALTER TABLE t1 SWAP WITH t2;

-- After swapping, t1 now has t2's schema, and t2 has t1's schema
DESC t1;
DESC t2;
```

## Tag Operations

Assigns or removes governance tags on a table. Governance tags are key-value metadata for classification and data governance. Tags must be created with [CREATE TAG](../08-tag/01-ddl-create-tag.md) first. For full details, see [SET TAG / UNSET TAG](../08-tag/04-ddl-set-tag.md).

### Syntax

```sql
ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
    SET TAG <tag_name> = '<value>' [, <tag_name> = '<value>' ...]

ALTER TABLE [ IF EXISTS ] [ <database_name>. ]<table_name>
    UNSET TAG <tag_name> [, <tag_name> ...]
```

### Examples

```sql
ALTER TABLE default.users SET TAG env = 'prod', owner = 'team_a';
ALTER TABLE default.users UNSET TAG env, owner;
```
