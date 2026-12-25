---
title: Stage 管理
sidebar_label: Stage 管理
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import DetailsWrap from '@site/src/components/DetailsWrap';

**Stage** 将简短的 `@stage_name` 映射到云对象存储（或 Databend 托管存储），使 SQL 查询与 [`COPY INTO`](./02-copy-into.md) 无需重复书写存储桶 URI 与密钥。

## 1. Stage 类型对比

| Stage 类型 | 引用路径 | 底层存储位置 | `DROP STAGE` 行为 |
|------------|----------|--------------|-------------------|
| **外部 Stage** | `@ext_stage/` | 自有 S3 / OSS / COS / GCS / Azure / MinIO 桶 | 仅删除元数据，桶内原文件保留不变 |
| **内部 Stage** | `@int_stage/` | Databend 托管存储（`CREATE STAGE int_stage;`） | 删除 Stage 并清理其中暂存文件 |
| **用户 Stage** | `@~/` | Databend 托管存储（每位用户自带、仅本人可见） | 不可删除 |

## 2. 连接对象存储并创建外部 Stage {/* #prepare-s3-data */}

<span id="authentication" />
<span id="connect-to-s3" />

通过 [`CONNECTION`](/sql/sql-commands/ddl/connection/create-connection) 集中保存云存储凭证，并在 [`CREATE STAGE`](/sql/sql-commands/ddl/stage/ddl-create-stage) 中引用：

<Tabs groupId="cloud-storage-conn">
<TabItem value="aws-iam" label="AWS S3（IAM 角色）" default>

Databend Cloud 生产首选方式——基于 STS 临时凭证，无需保存长期密钥。请先完成 [AWS IAM 角色授权](/guides/cloud/security/iam-role/aws)：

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
<TabItem value="aws-keys" label="AWS S3（访问密钥）">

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
<TabItem value="s3-compat" label="阿里云 OSS / 腾讯云 COS / MinIO">

所有兼容 S3 协议的对象存储（阿里云 OSS、腾讯云 COS、华为云 OBS、MinIO、Cloudflare R2）均只需补充 `ENDPOINT_URL`：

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
<TabItem value="gcs-azure" label="GCS 与 Azure Blob">

```sql
-- Google Cloud Storage（Base64 编码服务账号 JSON 凭证）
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
<summary>查看 AWS S3 最小权限只读 IAM 策略模板</summary>

将 `s3:ListBucket` 与 `s3:GetObject` 严格限定在目标目录前缀（若桶开启了 SSE-KMS 加密，需补充 `kms:Decrypt`）：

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

## 3. 上传、正则过滤（`PATTERN`）与直接查询 {/* #filtering-staged-files-with-pattern */}

<span id="verify-s3-access" />
<span id="load-sample-data" />
<span id="cleanup" />

`PATTERN` 使用 PCRE2 正则表达式匹配 `@<stage>[/<path>/]` 之后的相对路径（对象存储路径不支持 `{a,b}` 通配符展开）：

```sql
-- 通过 BendSQL PUT 上传本地文件，或生成 HTTP PUT 预签名链接
-- BendSQL 命令：PUT fs:///data/orders_*.parquet @raw_stage/2026/;
PRESIGN UPLOAD @raw_stage/2026/orders_01.parquet;

-- 按正则过滤列举或删除 Stage 文件
LIST @raw_stage/2026/ PATTERN = '.*[.]parquet';
REMOVE @raw_stage/2026/ PATTERN = 'tmp_.*[.]parquet';

-- 入库前直接用 SELECT 探查 Stage 文件
SELECT order_id, amount FROM @raw_stage/2026/orders_01.parquet (FILE_FORMAT => 'PARQUET') LIMIT 5;
CREATE FILE FORMAT my_csv TYPE = CSV SKIP_HEADER = 1;
SELECT $1 AS id, $2 AS status FROM @raw_stage/orders.csv (FILE_FORMAT => 'my_csv') LIMIT 5;
SELECT $1:event_id::STRING, $1:payload FROM @raw_stage/events.ndjson (FILE_FORMAT => 'NDJSON') LIMIT 5;
```

- **密钥轮换**：Stage 在创建时保存连接参数快照；轮换访问密钥或角色 ARN 后，请执行 `CREATE OR REPLACE STAGE ...` 刷新。
