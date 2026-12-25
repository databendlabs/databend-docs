---
title: Stages
sidebar_label: Stages
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import DetailsWrap from '@site/src/components/DetailsWrap';

A **Stage** maps a short `@stage_name` path to cloud object storage (or Databend-managed storage) so SQL queries and [`COPY INTO`](./02-copy-into.md) statements can read, filter, or export files without repeating bucket URIs and credentials.

## 1. Stage Types

| Stage Type | Path | Storage Location | `DROP STAGE` Behavior |
|------------|------|------------------|-----------------------|
| **External Stage** | `@ext_stage/` | Your S3 / OSS / COS / GCS / Azure / MinIO bucket | Drops stage metadata only; bucket files stay untouched |
| **Internal Stage** | `@int_stage/` | Databend managed storage (`CREATE STAGE int_stage;`) | Deletes the stage and its staged files |
| **User Stage** | `@~/` | Databend managed storage (built-in per user, private) | Cannot be dropped |

## 2. Connect Object Storage & Create an External Stage {/* #prepare-s3-data */}

<span id="authentication" />
<span id="connect-to-s3" />

Store credentials in a reusable [`CONNECTION`](/sql/sql-commands/ddl/connection/create-connection) and reference it in [`CREATE STAGE`](/sql/sql-commands/ddl/stage/ddl-create-stage):

<Tabs groupId="cloud-storage-conn">
<TabItem value="aws-iam" label="AWS S3 (IAM Role)" default>

Recommended on Databend Cloud—uses temporary STS credentials without storing keys. Complete [AWS IAM Role Authorization](/guides/cloud/security/iam-role/aws) first:

```sql
CREATE CONNECTION s3_conn
    STORAGE_TYPE = 's3'
    ROLE_ARN = 'arn:aws:iam::987654321987:role/databend-s3-role'
    EXTERNAL_ID = 'my-external-id-123'
    REGION = 'us-east-2';

CREATE STAGE raw_stage
    URL = 's3://my-bucket/load/'
    CONNECTION = (CONNECTION_NAME = 's3_conn');
```

</TabItem>
<TabItem value="aws-keys" label="AWS S3 (Access Keys)">

```sql
CREATE CONNECTION s3_conn
    STORAGE_TYPE = 's3'
    ACCESS_KEY_ID = '<your-access-key-id>'
    SECRET_ACCESS_KEY = '<your-secret-access-key>'
    REGION = 'us-east-2';

CREATE STAGE raw_stage
    URL = 's3://my-bucket/load/'
    CONNECTION = (CONNECTION_NAME = 's3_conn');
```

</TabItem>
<TabItem value="s3-compat" label="OSS / COS / MinIO">

Pass `ENDPOINT_URL` for any S3-compatible object store (Alibaba Cloud OSS, Tencent COS, MinIO, Cloudflare R2):

```sql
CREATE CONNECTION oss_conn
    STORAGE_TYPE = 's3'
    ENDPOINT_URL = 'https://oss-cn-hangzhou.aliyuncs.com'
    ACCESS_KEY_ID = '<access-key-id>'
    SECRET_ACCESS_KEY = '<secret-access-key>';

CREATE STAGE raw_stage
    URL = 's3://my-oss-bucket/load/'
    CONNECTION = (CONNECTION_NAME = 'oss_conn');
```

</TabItem>
<TabItem value="gcs-azure" label="GCS & Azure Blob">

```sql
-- Google Cloud Storage (base64-encoded service account JSON)
CREATE CONNECTION gcs_conn STORAGE_TYPE = 'gcs' CREDENTIAL = '<base64-service-account-json>';
CREATE STAGE gcs_stage URL = 'gcs://my-bucket/load/' CONNECTION = (CONNECTION_NAME = 'gcs_conn');

-- Azure Blob Storage
CREATE CONNECTION az_conn
    STORAGE_TYPE = 'azblob'
    ENDPOINT_URL = 'https://<account>.blob.core.windows.net'
    ACCOUNT_NAME = '<account>'
    ACCOUNT_KEY = '<account-key>';
CREATE STAGE az_stage URL = 'azblob://my-container/load/' CONNECTION = (CONNECTION_NAME = 'az_conn');
```

</TabItem>
</Tabs>

<span id="access-keys" />

<DetailsWrap>

<details>
<summary>Minimum read-only AWS IAM policy for S3 stages</summary>

Scope `s3:ListBucket` and `s3:GetObject` to your target prefix (add `kms:Decrypt` if the bucket uses SSE-KMS):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:GetBucketLocation", "Resource": "arn:aws:s3:::my-bucket" },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::my-bucket",
      "Condition": { "StringLike": { "s3:prefix": ["load/", "load/*"] } }
    },
    { "Effect": "Allow", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::my-bucket/load/*" }
  ]
}
```

</details>

</DetailsWrap>

## 3. Upload, Filter (`PATTERN`) & Query Staged Files {/* #filtering-staged-files-with-pattern */}

<span id="verify-s3-access" />
<span id="load-sample-data" />
<span id="cleanup" />

`PATTERN` uses PCRE2 regular expressions against the relative path after `@<stage>[/<path>/]` (object-storage paths do not use `{a,b}` glob expansion):

```sql
-- Upload local files via BendSQL PUT or generate a presigned HTTP PUT URL
-- In BendSQL: PUT fs:///data/orders_*.parquet @raw_stage/2026/;
PRESIGN UPLOAD @raw_stage/2026/orders_01.parquet;

-- List or remove staged files matching a regex pattern
LIST @raw_stage/2026/ PATTERN = '.*[.]parquet';
REMOVE @raw_stage/2026/ PATTERN = 'tmp_.*[.]parquet';

-- Query staged files directly before loading with COPY INTO
SELECT order_id, amount FROM @raw_stage/2026/orders_01.parquet (FILE_FORMAT => 'PARQUET') LIMIT 5;
CREATE FILE FORMAT my_csv TYPE = CSV SKIP_HEADER = 1;
SELECT $1 AS id, $2 AS status FROM @raw_stage/orders.csv (FILE_FORMAT => 'my_csv') LIMIT 5;
SELECT $1:event_id::STRING, $1:payload FROM @raw_stage/events.ndjson (FILE_FORMAT => 'NDJSON') LIMIT 5;
```

- **Credential rotation**: Stages snapshot connection parameters at creation time; recreate affected stages (`CREATE OR REPLACE STAGE ...`) after rotating keys or IAM roles.
