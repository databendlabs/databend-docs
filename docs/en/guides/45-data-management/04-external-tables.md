---
title: External Tables & Storage Tiering
sidebar_label: External Tables
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.955"/>

Regular Fuse tables use Databend's managed storage automatically. Use an **external table** when you want Databend to store a writable Fuse table inside your own S3 bucket (for example, to control bucket lifecycle rules or share tables via [Data Sharing](./05-data-sharing.md)).

> An external Fuse table manages its own Parquet blocks and snapshots in your bucket—it does not query arbitrary pre-existing files. To query or load existing files, use [Stages & `COPY INTO`](/guides/load-data/stages).

## 1. Create an External Fuse Table

Prepare an S3 bucket and [AWS IAM Role](/guides/cloud/security/iam-role) (or access keys) with the [required bucket permissions](/sql/sql-commands/ddl/table/ddl-create-table-external-location#bucket-permissions), create a [`CONNECTION`](/sql/sql-commands/ddl/connection/create-connection), and bind the table or database to an `s3://` path:

```sql
CREATE CONNECTION my_s3
    STORAGE_TYPE = 's3'
    ROLE_ARN = '<your-role-arn>';

-- Option A: Specify external location on an individual table
CREATE DATABASE external_analytics;
CREATE TABLE external_analytics.events (id INT, event_time TIMESTAMP)
    's3://mybucket/events/'
    CONNECTION = (CONNECTION_NAME = 'my_s3');

-- Option B: Set database-wide external storage defaults for all new tables
CREATE DATABASE external_logs OPTIONS (
    DEFAULT_STORAGE_CONNECTION = 'my_s3',
    DEFAULT_STORAGE_PATH = 's3://mybucket/logs/',
    DEFAULT_S3_STORAGE_CLASS = 'intelligent_tiering'
);
CREATE TABLE external_logs.app_events (id INT);
```

## 2. Choose an S3 Storage Class {/* #s3-storage-class */}

Select an S3 storage class (case-insensitive) for new objects written to non-temporary external S3 Fuse tables:

| Value | When to Use |
|-------|-------------|
| `standard` | Frequently accessed operational or hot analytical tables |
| `intelligent_tiering` | Tables with changing or unknown access patterns (review [AWS Intelligent-Tiering pricing](https://aws.amazon.com/s3/storage-classes/intelligent-tiering/)) |

```sql
-- Set on table creation
CREATE TABLE external_analytics.archive_events (id INT)
    's3://mybucket/archive_events/'
    CONNECTION = (CONNECTION_NAME = 'my_s3')
    S3_STORAGE_CLASS = 'intelligent_tiering';

-- Change or clear on an existing table (affects future writes only)
ALTER TABLE external_analytics.events SET OPTIONS (S3_STORAGE_CLASS = 'intelligent_tiering');
ALTER TABLE external_analytics.events SET OPTIONS (S3_STORAGE_CLASS = 'standard');
ALTER TABLE external_analytics.events UNSET OPTIONS (S3_STORAGE_CLASS);

-- Or set a database default for newly created external tables
ALTER DATABASE external_analytics SET OPTIONS (DEFAULT_S3_STORAGE_CLASS = 'intelligent_tiering');

-- Inspect stored table options
SET hide_options_in_show_create_table = 0;
SHOW CREATE TABLE external_analytics.events;
```

### Key Rules & Limits

- **Future writes only**: Changing `S3_STORAGE_CLASS` does not rewrite or delete existing S3 objects. `UNSET OPTIONS (S3_STORAGE_CLASS)` removes the table setting without reapplying `DEFAULT_S3_STORAGE_CLASS` (set `'standard'` explicitly to enforce S3 Standard).
- **Database defaults**: Setting `DEFAULT_S3_STORAGE_CLASS` alone does not make tables external—the table must specify an external location or inherit `DEFAULT_STORAGE_PATH` + `DEFAULT_STORAGE_CONNECTION`.
- **Supported objects**: Non-temporary external S3 Fuse tables only. Internal tables, temporary tables, materialized views, and dynamic tables reject `S3_STORAGE_CLASS`. If your bucket IAM policy restricts `s3:PutObject` by storage class, permit the configured class.
