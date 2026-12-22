---
title: "使用 Dory 连接 Databend Cloud"
sidebar_label: "Dory 连接 Databend Cloud"
---

import StepsWrap from '@site/src/components/StepsWrap';
import StepContent from '@site/src/components/Steps/step-content';

使用 Dory Desktop 连接 Databend Cloud 计算集群，并通过查询确认当前数据库。

<StepsWrap>
<StepContent number="1">

### 安装 Databend Studio

1. 在搭载 Apple 芯片的 Mac 上安装 [Dory Desktop](https://github.com/dorylab/dory/releases/latest) 0.42.2 或更高版本。
2. 在 Dory 中打开**应用中心**。
3. 打开 [Databend Studio](https://github.com/dorylab/databend-driver/tree/main/studio)，点击右上角的**安装**。

![Dory 应用中心的 Databend Studio 详情页，右上角有安装按钮](@site/static/img/connect/dory-install.png)

</StepContent>
<StepContent number="2">

### 获取计算集群的连接信息

1. 登录 [Databend Cloud](https://app.databend.com/)。
2. 在首页点击**连接**。
3. 选择数据库和计算集群。保留[连接信息](/guides/cloud/resources/warehouses)窗口，供下一步填写。

</StepContent>
<StepContent number="3">

### 添加数据源

1. 在 Dory 中打开**数据源**，点击**添加数据源**。
2. 在**类型**中选择 **Databend**。

![Dory 添加数据源窗口的类型菜单中列出了 Databend](@site/static/img/connect/dory-type.png)

将**连接**窗口中的信息分别填入对应字段。

| 字段 | 取值 |
| --- | --- |
| 数据源名称 | `Databend Cloud` |
| 端点地址 | `https://<host>:443`，将 `<host>` 替换为租户主机名 |
| 用户名 | SQL 用户名 |
| 密码 | SQL 密码 |
| 数据库 | 所选数据库的名称 |
| 计算仓库 | 所选计算集群的名称 |

如果你复制了 `databend://` 连接字符串，只需提取主机名和端口来构造 HTTPS 地址。请勿在地址中包含用户名和密码。

![Dory 中的 Databend Cloud 连接示例](@site/static/img/connect/dory-cloud.png)

点击**测试**。测试成功后，点击**创建**。Dory 会打开**概览**页面。

</StepContent>
<StepContent number="4">

### 运行查询

在**概览**中打开 **SQL 控制台**。输入以下 SQL，点击**运行**。

```sql
SELECT current_database() AS db, sum(number) AS total
FROM numbers(10);
```

查询返回一行数据。`db` 列显示当前数据库名，`total` 列显示 0 到 9 的总和 `45`。

下图以本地 Databend 实例的 `default` 数据库为例，展示同一条 SQL 的查询结果。

![Dory SQL 控制台返回 default 和 45](@site/static/img/connect/dory-sql.png)

</StepContent>
</StepsWrap>
