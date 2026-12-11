---
title: Airflow
slug: airflow
---

{/* 文件名以 "workflow-" 开头，使自动生成的侧边栏把本页显示在 Vector 之后。slug 使 URL 保持简短。 */}

[Apache Airflow](https://airflow.apache.org/) 是一个开源平台，用 Python 代码定义、调度和监控工作流。本指南介绍如何用 Airflow 把本地 CSV 或 NDJSON 文件导入 Databend Cloud。Airflow 先把每个文件上传到 Amazon S3，然后在 Databend Cloud 中运行 [COPY INTO](/sql/sql-commands/dml/dml-copy-into-table)，把文件从 S3 导入表中。

本指南的完整代码在 GitHub 仓库 [databendcloud/airflow-demo](https://github.com/databendcloud/airflow-demo) 中。仓库包含启动脚本、DAG、样例数据和依赖清单。

## 工作原理

工作流是一个 Airflow DAG（有向无环图），包含两个任务：

```
Local CSV/NDJSON file
      │  Task 1: upload_to_s3 (LocalFilesystemToS3Operator)
      ▼
Amazon S3 (staging)
      │  Task 2: copy_into_databend (PythonOperator runs COPY INTO)
      ▼
Databend Cloud table
```

- Airflow 是唯一的调度器。您不需要用 Databend [TASK](/sql/sql-commands/ddl/task/) 轮询 S3。所有运行状态和日志都在 Airflow 中。
- 任务 2 只在任务 1 成功后启动。如果上传失败，Airflow 不运行导入。
- `COPY INTO` 跳过已经导入的文件。因此，您可以再次运行 DAG，同一个文件不会导入两次。
- S3 保留一份原始文件。您可以用这份文件回溯或重新导入数据。

## 准备工作

请确认您有：

- Python 3.11。
- 一个 Amazon S3 存储桶，以及一个可以读写该存储桶的 AWS 访问密钥。
- 一个 Databend Cloud 计算集群及其连接信息。获取连接信息的方法，请参见[获取连接信息](/guides/cloud/resources/warehouses#获取连接信息)。

## 第 1 步：安装 Airflow 和依赖

示例使用以下软件包：

| 软件包 | 用途 |
|--------|------|
| `apache-airflow` | 调度器。本指南使用 2.9.3 版本。 |
| `apache-airflow-providers-amazon` | 提供 AWS 算子，例如 `LocalFilesystemToS3Operator`。 |
| `databend-driver` | Databend Python 驱动。DAG 用 `BlockingDatabendClient` 运行 `COPY INTO`。更多信息，请参见 [Python](/guides/connect/drivers/python)。 |

创建虚拟环境并安装软件包。Airflow constraints 文件锁定所有依赖的版本：

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install "apache-airflow==2.9.3" \
  --constraint "https://raw.githubusercontent.com/apache/airflow/constraints-2.9.3/constraints-3.11.txt"
pip install apache-airflow-providers-amazon databend-driver
```

## 第 2 步：准备样例数据和目标表

1. 创建文件 `data/sample.ndjson`。每行是一个 JSON 对象：

   ```json
   {"id": 1, "name": "alice", "amount": 10.5}
   {"id": 2, "name": "bob", "amount": 20.0}
   {"id": 3, "name": "carol", "amount": 33.3}
   ```

2. 登录 Databend Cloud。在工作区（Worksheet）中创建一张与数据结构对应的表：

   ```sql
   CREATE TABLE IF NOT EXISTS airflow_demo (
       id     INT,
       name   VARCHAR,
       amount DOUBLE
   );
   ```

## 第 3 步：启动 Airflow

1. 在项目目录中创建脚本 `start_airflow.sh`：

   ```bash title='start_airflow.sh'
   #!/usr/bin/env bash
   # Start Airflow in standalone mode (web UI + scheduler).
   # On the first start, Airflow creates an admin account and prints the password in the log.
   set -euo pipefail

   cd "$(dirname "$0")"

   export AIRFLOW_HOME="$(pwd)/airflow_home"
   export AIRFLOW__CORE__DAGS_FOLDER="$(pwd)/dags"
   export AIRFLOW__CORE__LOAD_EXAMPLES=False

   # standalone starts child processes that find `airflow` in PATH.
   # Put the venv bin folder first in PATH. Otherwise, a global airflow (for example, from Homebrew)
   # can start and cause `ImportError: cannot import name 'escape' from 'jinja2'`.
   export VIRTUAL_ENV="$(pwd)/.venv"
   export PATH="$(pwd)/.venv/bin:$PATH"

   exec .venv/bin/airflow standalone
   ```

   脚本设置以下各项：

   | 设置 | 说明 |
   |------|------|
   | `AIRFLOW_HOME` | Airflow 把元数据库、配置和日志放在项目目录的 `airflow_home/` 中。 |
   | `AIRFLOW__CORE__DAGS_FOLDER` | Airflow 从 `dags/` 加载 DAG。格式为 `AIRFLOW__<SECTION>__<KEY>` 的环境变量覆盖 `airflow.cfg` 中的同名配置项。 |
   | `AIRFLOW__CORE__LOAD_EXAMPLES=False` | Airflow 不加载示例 DAG。 |
   | `PATH` | `airflow standalone` 的子进程使用虚拟环境中的 Airflow。 |

2. 运行脚本：

   ```bash
   chmod +x start_airflow.sh
   ./start_airflow.sh
   ```

   `standalone` 模式在一个进程中启动 Web 服务器、调度器和触发器。此模式只用于本地开发和测试。

   ![启动 Airflow](@site/static/img/integration/airflow-start.jpg)

3. 获取 admin 密码。Airflow 把密码打印在终端日志中，并写入 `airflow_home/standalone_admin_password.txt`。

4. 在浏览器中打开 `http://localhost:8080`。用 `admin` 用户登录。

## 第 4 步：创建 DAG

创建文件 `dags/csv_ndjson_to_databend.py`：

```python title='dags/csv_ndjson_to_databend.py'
"""
Load a local CSV / NDJSON file into Databend Cloud with Airflow.

  1. upload_to_s3       -- upload the local file to an S3 staging path
  2. copy_into_databend -- run COPY INTO in Databend Cloud to load the file from S3

Task 2 runs only after task 1 succeeds. COPY INTO skips files that it already
loaded, so a rerun does not load the same file again.
"""

from __future__ import annotations

import pendulum
from airflow.models.dag import DAG
from airflow.models import Variable
from airflow.operators.python import PythonOperator
from airflow.providers.amazon.aws.transfers.local_to_s3 import (
    LocalFilesystemToS3Operator,
)

# ---- Parameters -----------------------------------------------------------
LOCAL_FILE_PATH = "/path/to/airflow-demo/data/sample.ndjson"  # Local file to load
S3_KEY = "ingest/sample.ndjson"                               # S3 staging key in the bucket
TARGET_TABLE = "airflow_demo"                                 # Databend target table
FILE_FORMAT = "NDJSON"                                        # Or CSV
# ---------------------------------------------------------------------------


def copy_into_databend(**context) -> None:
    """Run COPY INTO in Databend Cloud to load the staged file from S3."""
    from databend_driver import BlockingDatabendClient

    dsn = Variable.get("databend_dsn")
    bucket = Variable.get("s3_bucket")

    # This demo sends the AWS access key in the SQL.
    # For production, use a Databend CONNECTION object.
    aws_key = Variable.get("aws_access_key_id")
    aws_secret = Variable.get("aws_secret_access_key")

    if FILE_FORMAT.upper() == "CSV":
        file_format_clause = (
            "FILE_FORMAT = (TYPE = CSV SKIP_HEADER = 1 FIELD_DELIMITER = ',')"
        )
    else:
        file_format_clause = "FILE_FORMAT = (TYPE = NDJSON)"

    copy_sql = f"""
        COPY INTO {TARGET_TABLE}
        FROM 's3://{bucket}/{S3_KEY}'
        CONNECTION = (
            AWS_KEY_ID = '{aws_key}'
            AWS_SECRET_KEY = '{aws_secret}'
        )
        {file_format_clause}
        PURGE = FALSE
        ON_ERROR = ABORT
    """

    client = BlockingDatabendClient(dsn)
    conn = client.get_conn()
    rows = conn.exec(copy_sql)
    print(f"COPY INTO finished. Result: {rows}")


with DAG(
    dag_id="csv_ndjson_to_databend",
    schedule="@hourly",                       # Change to a cron expression if necessary
    start_date=pendulum.datetime(2024, 1, 1, tz="UTC"),
    catchup=False,
    max_active_runs=1,
    tags=["databend", "s3", "ingest"],
) as dag:

    upload_to_s3 = LocalFilesystemToS3Operator(
        task_id="upload_to_s3",
        filename=LOCAL_FILE_PATH,
        dest_key=S3_KEY,
        dest_bucket="{{ var.value.s3_bucket }}",
        aws_conn_id="aws_default",
        replace=True,
    )

    copy_task = PythonOperator(
        task_id="copy_into_databend",
        python_callable=copy_into_databend,
    )

    upload_to_s3 >> copy_task
```

把 `LOCAL_FILE_PATH` 设为样例文件的绝对路径。要更换源文件、目标表或文件格式，只需修改文件顶部的参数。

`copy_into_databend` 函数：

- 用 `Variable.get(...)` 读取所有凭证和配置。代码中不包含凭证。
- 根据文件格式添加 `FILE_FORMAT` 子句。对于 CSV，跳过表头行并设置字段分隔符。
- 设置 `PURGE = FALSE`。导入后，Databend 不删除 S3 上的源文件。
- 设置 `ON_ERROR = ABORT`。遇到第一个错误时，导入停止。
- 在函数内部导入 `databend_driver`。调度器解析 DAG 时不加载该驱动。

DAG 设置：

| 设置 | 说明 |
|------|------|
| `schedule="@hourly"` | 每小时运行一次 DAG。要在每天 02:00 运行，使用 cron 表达式 `"0 2 * * *"`。 |
| `catchup=False` | 不为过去的时间段补跑 DAG。 |
| `max_active_runs=1` | 同一时刻只运行一个 DAG 实例。这可以防止两次导入同时进行。 |
| `dest_bucket="{{ var.value.s3_bucket }}"` | 在运行时用 Jinja 模板从 Variable 读取存储桶名。 |
| `upload_to_s3 >> copy_task` | 设置依赖关系：`upload_to_s3` 成功后，`copy_task` 才运行。 |

![Airflow DAG](@site/static/img/integration/airflow-dag.png)

## 第 5 步：配置 Connection 和 Variable

运行 DAG 前，在 Airflow Web UI 中添加凭证和配置。

1. 进入 **Admin** > **Connections**。添加连接 `aws_default`，填写您的 AWS 访问密钥 ID 和私有访问密钥。`LocalFilesystemToS3Operator` 用此连接把文件上传到 S3。

2. 进入 **Admin** > **Variables**。添加以下变量：

   | Key | 值 |
   |-----|----|
   | `s3_bucket` | 暂存存储桶名，例如 `my-ingest-bucket`。 |
   | `databend_dsn` | Databend Cloud 连接串。 |
   | `aws_access_key_id` | AWS 访问密钥 ID。`COPY INTO` 用它读取 S3。 |
   | `aws_secret_access_key` | AWS 私有访问密钥。`COPY INTO` 用它读取 S3。 |

   在 Databend Cloud 的 **Connect** 页面获取 `databend_dsn` 的值。格式为：

   ```text
   databend://<user>:<password>@<host>:443/<database>?sslmode=enable&warehouse=<warehouse>
   ```

## 第 6 步：运行 DAG 并验证数据

1. 在 Airflow Web UI 的 DAG 列表中找到 DAG `csv_ndjson_to_databend`。
2. 打开 DAG 的开关，取消暂停。
3. 点击 ▶ 按钮触发 DAG。您不需要等到下一个整点。
4. 打开 **Grid** 或 **Graph** 视图。确认 `upload_to_s3` 先成功，然后 `copy_into_databend` 成功。
5. 打开 `copy_into_databend` 的日志。确认日志显示 `COPY INTO finished. Result: ...`。
6. 在 Databend Cloud 工作区中查询目标表：

   ```sql
   SELECT * FROM airflow_demo;
   ```

   表中包含样例文件的三行数据：

   ![Databend Cloud 中的查询结果](@site/static/img/integration/airflow-result.png)

## 生产环境建议

本示例把凭证保存在 Airflow Variable 中，并把 AWS 访问密钥放在 SQL 中。在生产环境使用此工作流前，请做以下修改：

- 把凭证保存在 Airflow [Secrets Backend](https://airflow.apache.org/docs/apache-airflow/stable/security/secrets/secrets-backend/index.html) 中，例如 AWS Secrets Manager 或 HashiCorp Vault。不要以明文形式把凭证保存在 Variable 中。
- 不要把 AWS 访问密钥放在 `COPY INTO` 语句中。在 Databend Cloud 中创建 [CONNECTION](/sql/sql-commands/ddl/connection/create-connection) 对象，并在 DAG 中引用连接名。这样，凭证只保存在 Databend Cloud 中。
- 每批数据使用唯一的 S3 key，例如 `ingest/2026-06-29/sample.ndjson`。如果 DAG 向同一个 key 写入新内容，请确认 `COPY INTO` 文件去重的结果符合您的数据要求。唯一的 key 还能显示每批数据的来源。
- 为任务设置 `retries` 和 `retry_delay`。添加失败回调，例如邮件或 Slack 消息，在任务失败时发送告警。
