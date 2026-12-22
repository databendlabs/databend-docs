---
title: "Connect with Dory (Self-hosted)"
sidebar_label: "Connect with Dory (Self-hosted)"
---

import StepsWrap from '@site/src/components/StepsWrap';
import StepContent from '@site/src/components/Steps/step-content';

Connect Dory Desktop to a local Databend instance and run a query without creating a table.

<StepsWrap>
<StepContent number="1">

### Install Databend Studio

1. Install [Dory Desktop](https://github.com/dorylab/dory/releases/latest) 0.42.2 or later on a Mac with Apple silicon.
2. In Dory, open **App Center**.
3. Open [Databend Studio](https://github.com/dorylab/databend-driver/tree/main/studio) and click **Install** in the upper right.

![Databend Studio in Dory App Center with the Install button in the upper right](@site/static/img/connect/dory-install.png)

</StepContent>
<StepContent number="2">

### Start Databend

If you already have a Databend instance, use its SQL HTTP endpoint and credentials in the next step.

To start a temporary instance with Docker, replace `<your-password>` with a password of your choice. Run this command in a terminal.

```bash
docker run -d --rm --name databend-dory \
  -p 127.0.0.1:8000:8000 \
  -e QUERY_DEFAULT_USER=tutorial \
  -e QUERY_DEFAULT_PASSWORD='<your-password>' \
  datafuselabs/databend:latest
```

</StepContent>
<StepContent number="3">

### Add the data source

1. In Dory, open **Data Sources** and click **Add data source**.
2. Select **Databend** as the **Type**.

![Databend in the Type menu of the Dory data source dialog](@site/static/img/connect/dory-type.png)

Enter the connection settings for the local instance.

| Field | Value |
| --- | --- |
| Data source name | `Databend` |
| Endpoint URL | `http://127.0.0.1:8000` |
| Username | `tutorial` |
| Password | The password you set in the Docker command |
| Database | `default` |
| Warehouse and Role | Leave both fields empty. |

Click **Test**.

![Successful connection to the local Databend instance in Dory](@site/static/img/connect/dory-local.png)

When the test succeeds, click **Create**. Dory opens **Overview**.

Expand **Connection details** to check the database and server version.

![Dory Overview with the SQL Console shortcut and local Databend connection details](@site/static/img/connect/dory-connected.png)

</StepContent>
<StepContent number="4">

### Run a query

In **Overview**, open **SQL Console**. Enter this query and click **Run**.

```sql
SELECT current_database() AS db, sum(number) AS total
FROM numbers(10);
```

The result has one row. For the Docker instance, the `db` column shows `default`. The `total` column shows `45`, the sum of the numbers 0 through 9.

![Dory SQL Console with the result default and 45](@site/static/img/connect/dory-sql.png)

</StepContent>
<StepContent number="5">

### Preview files and compare snapshots (optional)

This example uses six orders from a CSV file on a local Databend instance.

In **Stage**, select a CSV file to preview the rows. If the first row contains column names, select **First row contains names**. Click **Configure table** to review the column mapping before import.

![Dory Stage preview of six orders in dory_orders.csv](@site/static/img/connect/dory-stage.png)

After an import and an update, open **Time Travel**. Select the FUSE table and the latest snapshot to preview the updated rows.

![Dory Time Travel with the snapshot list and a preview of the selected version](@site/static/img/connect/dory-time-travel.png)

Click **Compare versions**. Set **Baseline** to the snapshot before the update. Under **Match by**, choose a key that is unique and non-null in both snapshots.

In this example, matching by `order_id` shows that orders `1001`, `1003`, and `1006` changed from `Packed` to `Shipped`.

![Dory Time Travel showing three modified orders and their previous and current status](@site/static/img/connect/dory-row-changes.png)

If you started the temporary container, run `docker stop databend-dory` when you finish. Docker removes the container and its data.

</StepContent>
</StepsWrap>
