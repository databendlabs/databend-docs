---
title: Data Sharing
sidebar_label: Data Sharing
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.982"/>

<EEFeature featureName='Data Sharing'/>

Data Sharing grants other tenants live, read-only SQL access to selected Fuse tables without copying underlying storage files. The **provider** tenant creates a `SHARE` and grants tables to it; the **consumer** tenant creates a read-only database `FROM SHARE`.

## Requirements {/* #prerequisites */}

- Databend **v1.2.949** or later.
- **Databend Cloud**: Provider and consumer must be in the **same region**, and shared tables must use an [external storage location](/guides/data-management/external-tables#s3-storage-class) in your own bucket.
- **Self-Hosted**: Provider and consumer must share the **same Databend Meta cluster**, hold an Enterprise license with `DataSharing`, and have network access from consumer Query nodes to the table storage.
- **Supported objects**: Fuse tables only (one database per Share). Views, non-Fuse engines, and tables with masking policies or row access policies cannot be shared.

## Provider & Consumer Quickstart {/* #quickstart */}

Each tenant uses its **tenant ID** (`SELECT CURRENT_TENANT_ID()`), not a SQL username or role name. Put tenant IDs containing hyphens or uppercase letters in backticks (for example, `` `consumer-tenant` ``).

### 1. Provider Setup

```sql
-- Check provider tenant ID to share with the consumer
SELECT CURRENT_TENANT_ID();

-- 1. Create an object-storage connection (S3, Azure Blob, or GCS)
CREATE CONNECTION share_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-access-key-id>'
    SECRET_ACCESS_KEY = '<your-secret-access-key>';

-- 2. Create or use Fuse tables stored at a location readable by share_conn
CREATE DATABASE orders_db;
CREATE TABLE orders_db.orders (id INT, region STRING, amount INT)
    's3://<your-bucket>/orders_db/'
    CONNECTION = (CONNECTION_NAME = 'share_conn');
INSERT INTO orders_db.orders VALUES (1, 'apac', 100), (2, 'emea', 200);

-- 3. Create the Share, grant database USAGE + table SELECT, and add consumer tenant IDs
CREATE SHARE sales_share CONNECTION = share_conn COMMENT = 'Shared order data';
GRANT USAGE ON DATABASE orders_db TO SHARE sales_share;
GRANT SELECT ON TABLE orders_db.orders TO SHARE sales_share;
ALTER SHARE sales_share ADD ACCOUNTS = consumer_acct;

-- 4. Verify outbound share
DESCRIBE SHARE sales_share;
SHOW SHARES LIKE 'sales_share';
```

### 2. Consumer Setup

```sql
-- Send your consumer tenant ID to the provider first
SELECT CURRENT_TENANT_ID();

-- Inspect inbound shares and mount a read-only database
SHOW SHARES;
DESCRIBE SHARE provider_acct.sales_share;

CREATE DATABASE shared_orders FROM SHARE provider_acct.sales_share;
SELECT id, region, amount FROM shared_orders.orders ORDER BY id;
```

## Access Control {/* #access-control */}

| Operation | Required Privileges |
|-----------|---------------------|
| `CREATE SHARE`, `ALTER SHARE`, `DROP SHARE` | Global `GRANT` privilege |
| `GRANT USAGE ON DATABASE ... TO SHARE` | Global `GRANT` + `USAGE` on the provider database |
| `GRANT SELECT ON TABLE ... TO SHARE` | Global `GRANT` + `SELECT` on the provider table |
| `REVOKE ... FROM SHARE` | Global `GRANT` (plus `USAGE` or `SELECT` if the object still exists) |
| `SHOW SHARES`, `DESCRIBE SHARE` | Lists only Shares owned by or granted to the current tenant |
| `CREATE DATABASE ... FROM SHARE` | Global `CREATE DATABASE` privilege on an authorized consumer tenant |

## Storage and Connections {/* #storage-and-connections */}

When a table is granted to a Share, Databend records only the table's storage URI—never the credentials. Consumer reads authenticate at query time through the Share's active `CONNECTION`, without exposing credentials to the consumer.

- The Share connection must match the storage type of the granted tables (`s3`, `azblob`, or `gcs`) and have read permission on the bucket.
- In production, bind a dedicated **read-only** connection to the Share even if the provider writes with a read-write connection.

### Rotate Share Credentials {/* #change-the-connection */}

Do **not** run `CREATE OR REPLACE SHARE` to rotate keys (that creates a new Share ID and breaks existing consumer databases). Instead, create a new connection and swap it in place before dropping the old connection:

```sql
CREATE CONNECTION replacement_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<new-access-key-id>'
    SECRET_ACCESS_KEY = '<new-secret-access-key>';

ALTER SHARE sales_share SET CONNECTION = replacement_conn;
```

## Manage Accounts, Grants & Lifecycle {/* #manage-shares */}

```sql
-- Add, remove, or replace the full consumer tenant list
ALTER SHARE sales_share ADD ACCOUNTS = acct_a, acct_b;
ALTER SHARE sales_share REMOVE ACCOUNTS = acct_a;
ALTER SHARE sales_share SET ACCOUNTS = acct_b; -- Replaces the entire list

-- Revoke one table, or revoke database USAGE (also removes all table grants)
REVOKE SELECT ON TABLE orders_db.orders FROM SHARE sales_share;
REVOKE USAGE ON DATABASE orders_db FROM SHARE sales_share;

-- Drop a Share (provider data is untouched; consumer reads stop)
DROP SHARE sales_share;
```

- **Re-created objects**: Dropping and re-creating a table, database, or Share creates a new internal ID. Re-grant a re-created table (`GRANT SELECT`), or drop and re-create the consumer database (`DROP DATABASE shared_orders; CREATE DATABASE shared_orders FROM SHARE ...`) if the provider database or Share was re-created.

## Streams on Shared Tables {/* #streams-on-shared-tables */}

Consumers can track incremental changes on shared tables by placing a `STREAM` inside a **local** consumer database:

```sql
-- 1. Provider enables change tracking on the source table
ALTER TABLE orders_db.orders SET OPTIONS(change_tracking = true);

-- 2. Consumer creates a stream and sink table in a local database
CREATE DATABASE local_analytics;
CREATE STREAM local_analytics.order_changes ON TABLE shared_orders.orders;
CREATE TABLE local_analytics.order_sink (id INT, region STRING, amount INT);

-- 3. Consume incremental rows (INSERT advances the stream offset)
INSERT INTO local_analytics.order_sink
SELECT id, region, amount FROM local_analytics.order_changes;
```

If the source table is dropped, the shared database is dropped, or `change_tracking` is paused, drop and re-create the stream.

- **Current snapshot only**: Consumers can query only the latest snapshot of a shared table (`AT (...)` Time Travel and starting a stream at a historical snapshot/timestamp are not supported). To share a historical state, the provider clones a snapshot (`CREATE TABLE ... CLONE ... AT (...)`) and grants `SELECT` on the cloned table to the Share.

## Share vs. ATTACH TABLE

| Mechanism | How It Works | Access Governance |
|-----------|--------------|-------------------|
| **`SHARE`** ([SQL Reference](/sql/sql-commands/ddl/share)) | Provider grants tables to a `SHARE`; consumer mounts `CREATE DATABASE ... FROM SHARE` | Managed in Databend Meta per consumer tenant and table; credentials stay hidden |
| **`ATTACH TABLE`** ([Architecture](/developer/architecture/how-databend-share-data-works)) | Consumer attaches a Fuse table directly from an object storage URI | Controlled solely by bucket IAM/storage credentials; no Share object |
