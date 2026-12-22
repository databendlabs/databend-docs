---
title: "使用 Dory 连接私有化部署的 Databend"
sidebar_label: "Dory 连接私有化部署的 Databend"
---

import StepsWrap from '@site/src/components/StepsWrap';
import StepContent from '@site/src/components/Steps/step-content';

使用 Dory Desktop 连接本地 Databend 实例并运行查询，无需建表。

<StepsWrap>
<StepContent number="1">

### 安装 Databend Studio

1. 在搭载 Apple 芯片的 Mac 上安装 [Dory Desktop](https://github.com/dorylab/dory/releases/latest) 0.42.2 或更高版本。
2. 在 Dory 中打开**应用中心**。
3. 打开 [Databend Studio](https://github.com/dorylab/databend-driver/tree/main/studio)，点击右上角的**安装**。

![Dory 应用中心的 Databend Studio 详情页，右上角有安装按钮](@site/static/img/connect/dory-install.png)

</StepContent>
<StepContent number="2">

### 启动 Databend

如果已有 Databend 实例，可直接在下一步使用该实例的 SQL HTTP 端点和登录凭据。

如果要用 Docker 启动临时实例，请将 `<your-password>` 替换为你设置的密码，然后在终端运行以下命令。

```bash
docker run -d --rm --name databend-dory \
  -p 127.0.0.1:8000:8000 \
  -e QUERY_DEFAULT_USER=tutorial \
  -e QUERY_DEFAULT_PASSWORD='<your-password>' \
  datafuselabs/databend:latest
```

</StepContent>
<StepContent number="3">

### 添加数据源

1. 在 Dory 中打开**数据源**，点击**添加数据源**。
2. 在**类型**中选择 **Databend**。

![Dory 添加数据源窗口的类型菜单中列出了 Databend](@site/static/img/connect/dory-type.png)

填写本地实例的连接信息。

| 字段 | 取值 |
| --- | --- |
| 数据源名称 | `Databend` |
| 端点地址 | `http://127.0.0.1:8000` |
| 用户名 | `tutorial` |
| 密码 | 在 Docker 命令中设置的密码 |
| 数据库 | `default` |
| 计算仓库和角色 | 均留空 |

点击**测试**。

![Dory 成功连接本地 Databend 实例](@site/static/img/connect/dory-local.png)

测试成功后，点击**创建**。Dory 会打开**概览**页面。

展开**连接详情**，查看当前数据库和服务器版本。

![Dory 概览中的 SQL 控制台入口和本地 Databend 连接详情](@site/static/img/connect/dory-connected.png)

</StepContent>
<StepContent number="4">

### 运行查询

在**概览**中打开 **SQL 控制台**。输入以下 SQL，点击**运行**。

```sql
SELECT current_database() AS db, sum(number) AS total
FROM numbers(10);
```

查询返回一行数据。使用上述 Docker 实例时，`db` 列显示 `default`，`total` 列显示 0 到 9 的总和 `45`。

![Dory SQL 控制台返回 default 和 45](@site/static/img/connect/dory-sql.png)

</StepContent>
<StepContent number="5">

### 预览 Stage 文件并对比快照（可选）

下面以本地 Databend 实例中的 6 条订单数据为例。

打开 **Stage 文件**，选择 CSV 文件预览数据。如果首行是列名，勾选**首行为列名**。点击**配置目标表**，在导入前核对字段映射。

![Dory 的 Stage 文件预览显示 dory_orders.csv 中的 6 条订单](@site/static/img/connect/dory-stage.png)

导入并更新数据后，打开**时间旅行**（Time Travel）。选择 FUSE 表和最新快照，预览更新后的数据。

![Dory 的快照列表和所选版本的数据预览](@site/static/img/connect/dory-time-travel.png)

点击**对比版本**，将**基准版本**设为更新前的快照。在**匹配字段**中选择在两个快照中都唯一且非空的键。

本例按 `order_id` 匹配，可以看到订单 `1001`、`1003` 和 `1006` 的状态从 `Packed` 变为 `Shipped`。

![Dory 显示 3 条订单更新前后的状态](@site/static/img/connect/dory-row-changes.png)

如果你启动了临时容器，操作完成后可运行 `docker stop databend-dory`。Docker 会删除该容器及其中的数据。

</StepContent>
</StepsWrap>
