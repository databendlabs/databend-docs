---
title: Superset
sidebar_position: 3
---
import StepsWrap from '@site/src/components/StepsWrap';
import StepContent from '@site/src/components/Steps/step-content';

[Superset](https://superset.apache.org/) is fast, lightweight, intuitive, and loaded with options that make it easy for users of all skill sets to explore and visualize their data, from simple line charts to highly detailed geospatial charts.

Databend integrates with Superset through two Python libraries: [databend-driver](https://github.com/databendlabs/bendsql/tree/main/bindings/python) and [databend-sqlalchemy](https://github.com/databendlabs/databend-sqlalchemy). To set up this integration, build a custom Docker image from the official Superset image with both libraries installed. `databend-driver` is the official Python client that communicates with Databend to run queries and fetch results. `databend-sqlalchemy` provides the SQLAlchemy dialect so Superset can translate and execute SQL queries against Databend.

## Tutorial: Integrating with Superset

This tutorial guides you through the process of integrating Databend Cloud with Superset.

<StepsWrap>
<StepContent number="1">

### Building Superset Image

These steps involve creating a customized Superset Docker image with Databend integration:

1. Starts with the official Superset Docker image as the foundational base. Edit the Dockerfile, permissions are elevated to install essential packages.

```shell title='Dockerfile'
FROM apache/superset:6.1.0
USER root
RUN uv pip install --python /app/.venv/bin/python --no-cache \
        "databend-driver==0.34.0" \
        "databend-sqlalchemy==0.5.5"
USER superset
```

2. Build a Docker image with the tag "superset-databend:v0.0.1" using the current directory as the build context.

```shell
docker build -t superset-databend:v0.0.1 .
```

3. Run a Docker container using the "superset-databend:v0.0.1" image.

```shell
docker run -d -p 8080:8088 -e "SUPERSET_SECRET_KEY=<your_secret_key>" --name superset --platform linux/x86_64 superset-databend:v0.0.1
```

</StepContent>
<StepContent number="2">

### Setting Up Superset

1. Apply any necessary database migrations to ensure that the Superset database schema is up to date.

```shell
docker exec -it superset superset db upgrade
```

2. Initializes Superset.

```shell
docker exec -it superset superset init
```

3. Create an administrator user.

```shell
docker exec -it superset superset fab create-admin \
           --username admin \
           --firstname Superset \
           --lastname Admin \
           --email admin@superset.com \
           --password admin
```

</StepContent>
<StepContent number="3">


### Connecting to Databend Cloud

1. Navigate to [http://localhost:8080/login/]( http://localhost:8080/login/) and use the credentials `admin/admin` for the username and password to log in.

2. Select **Settings** > **Data** > **Connect Database** to open the connection wizard.

![Alt text](/img/integration/superset-connect-db.png)

3. Select `Other` from the list of supported databases.

![Alt text](/img/integration/superset-select-other.png)

4. On the **BASIC** tab, set a display name, for example, `Databend`, and then enter the full SQLAlchemy DSN to connect to Databend Cloud. The DSN follows the format: `databend://<username>:<password>@<host>:443/<database>?warehouse=<warehouse_name>`, where each field corresponds to your warehouse's connection information. For information on how to obtain the connection details, refer to [Connecting to a Warehouse](/guides/cloud/resources/warehouses#connecting-to-a-warehouse).

:::note
The Databend data source does not yet support configuring the connection with individual parameters (separate host, port, username, password fields). You must connect using the full SQLAlchemy DSN, which includes the username, password, database, and warehouse in the URI: `databend://<username>:<password>@<host>:443/<database>?warehouse=<warehouse_name>`.
:::

![Alt text](/img/integration/superset-uri.png)

5. Click **TEST CONNECTION**, which should result in a popup message saying, "Connection looks good!".

</StepContent>
</StepsWrap>
