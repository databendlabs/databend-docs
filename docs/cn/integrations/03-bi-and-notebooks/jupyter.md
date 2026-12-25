---
title: Jupyter Notebook
sidebar_position: 6
---

[Jupyter Notebook](https://jupyter.org) 是一款基于网页的交互式应用程序，可用于创建包含实时代码、交互式图表、控件、公式、图像等内容的笔记本文档，并轻松共享这些文档。它支持通过内核运行多种编程语言，如 Julia、Python、Ruby、Scala、Haskell 和 R，具有极强的通用性。

通过 Python 的 SQLAlchemy 库或 [ipython-sql](https://github.com/catherinedevlin/ipython-sql)，你可以在 Jupyter Notebook 中连接 Databend 与 Databend Cloud，直接执行查询并可视化结果。

## 教程一：使用 SQLAlchemy 集成 Databend 与 Jupyter Notebook

本教程介绍如何部署本地 Databend 实例和 Jupyter Notebook，并通过示例笔记本使用 SQLAlchemy 连接本地 Databend，完成数据写入与可视化。

开始前请确保已完成以下准备工作：

- 系统中已安装 [Python](https://www.python.org/)  
- 已将示例笔记本 [databend.ipynb](https://datafuse-1253727613.cos.ap-hongkong.myqcloud.com/integration/databend.ipynb) 下载到本地文件夹

### 步骤 1. 部署 Databend

1. 按照 [部署指南](/guides/self-hosted) 部署本地 Databend  
2. 在 Databend 中创建 SQL 用户，该账户将用于在 Jupyter Notebook 中连接 Databend

```sql
CREATE ROLE user1_role;
GRANT ALL ON *.* TO ROLE user1_role;
CREATE USER user1 IDENTIFIED BY 'abc123' WITH DEFAULT_ROLE = 'user1_role';
GRANT ROLE user1_role TO user1;
```

### 步骤 2. 部署 Jupyter Notebook

1. 使用 pip 安装 Jupyter Notebook：

```shell
pip install notebook
```

2. 安装依赖项：

```shell
pip install sqlalchemy
pip install pandas
pip install pymysql
```

### 步骤 3. 运行示例笔记本

1. 运行以下命令启动 Jupyter Notebook：

```shell
jupyter notebook
```

启动后，默认浏览器将自动打开（或新建标签页）访问以下 URL：http://localhost:8888/tree

![Alt text](/img/integration/notebook-tree.png)

2. 在 **Files** 标签页中，导航至下载的示例笔记本并打开它。

3. 在示例笔记本中按顺序运行单元格。完成后，你将在本地 Databend 中创建包含 5 行数据的表，并通过条形图可视化数据。

![Alt text](/img/integration/integration-gui-jupyter.png)

## 教程二：使用 ipython-sql 集成 Databend 与 Jupyter Notebook

本教程介绍如何部署本地 Databend 实例和 Jupyter Notebook，并通过 [ipython-sql](https://github.com/catherinedevlin/ipython-sql) 连接本地 Databend，完成数据写入与可视化。

开始前请确保系统中已安装 [Python](https://www.python.org/)。

### 步骤 1. 部署 Databend

1. 按照[部署指南](/guides/self-hosted)部署本地 Databend。
2. 在 Databend 中创建 SQL 用户，用于在 Jupyter Notebook 中连接 Databend。

```sql
CREATE ROLE user1_role;
GRANT ALL ON *.* TO ROLE user1_role;
CREATE USER user1 IDENTIFIED BY 'abc123' WITH DEFAULT_ROLE = 'user1_role';
GRANT ROLE user1_role TO user1;
```

### 步骤 2. 部署 Jupyter Notebook

1. 使用 pip 安装 Jupyter Notebook：

```shell
pip install notebook
```

2. 安装依赖项：

:::note
本教程示例需要 SQLAlchemy 2.0 以下版本。在 SQLAlchemy 2.0 及更高版本中，`result.DataFrame()` 方法已移除，你可以直接使用 pandas 从查询结果构建 DataFrame 并绘图。
:::

```shell
pip install ipython-sql databend-sqlalchemy
pip install sqlalchemy
```

### 步骤 3. 创建笔记本并连接 Databend

1. 运行以下命令启动 Jupyter Notebook：

```shell
jupyter notebook
```

启动后，默认浏览器将自动打开（或新建标签页）访问以下 URL：http://localhost:8888/tree

![Alt text](/img/integration/notebook-tree.png)

2. 选择 **New** > **Python 3** 创建笔记本。

3. 在不同单元格中依次运行以下代码。完成后，你将在本地 Databend 中创建包含 5 行数据的表，并通过条形图可视化数据。

```python title='In [1]:'
%load_ext sql
```

```sql title='In [2]:'
%%sql databend://user1:abc123@localhost:8000/default?sslmode=disable
create table if not exists user(created_at Date, count Int32);
insert into user values('2022-04-01', 5);
insert into user values('2022-04-01', 3);
insert into user values('2022-04-03', 4);
insert into user values('2022-04-03', 1);
insert into user values('2022-04-04', 10);
```

```python title='In [3]:'
result = %sql select created_at as date, count(*) as count from user group by created_at;
result
```

```python title='In [4]:'
%matplotlib inline

df = result.DataFrame()
df.plot.bar(x='date', y='count')
```

你现在可以在笔记本中看到条形图：

![Alt text](/img/integration/jupyter-ipython-sql.png)

## 教程三：使用 SQLAlchemy 集成 Databend Cloud 与 Jupyter Notebook

本教程介绍如何从 Databend Cloud 获取连接信息，启动 Jupyter Notebook，并通过 `databend-sqlalchemy` 连接 Databend Cloud，完成数据写入与可视化。

开始前请确保系统中已安装 [Python](https://www.python.org/)。

### 步骤 1. 获取连接信息

从 Databend Cloud 获取连接信息，具体操作请参阅[连接计算集群](/guides/cloud/resources/warehouses#connecting)。

### 步骤 2. 部署 Jupyter Notebook

1. 使用 pip 安装 Jupyter Notebook：

```shell
pip install notebook
```

2. 安装依赖项：

```shell
pip install databend-sqlalchemy sqlalchemy pandas matplotlib
```

### 步骤 3. 创建笔记本并连接 Databend Cloud

1. 运行以下命令启动 Jupyter Notebook：

```shell
jupyter notebook
```

启动后，默认浏览器将打开 http://localhost:8888/tree。

![Alt text](@site/static/img/documents/pricing-billing/notebook-tree.png)

2. 选择 **New** > **Python 3** 创建笔记本。

3. 在不同单元格中依次运行以下代码，在 Databend Cloud 中创建表、写入 5 行数据并绘制条形图：

```python
from sqlalchemy import create_engine, text
import databend_sqlalchemy
import matplotlib.pyplot as plt
import pandas as pd
```

```python
engine = create_engine(
    "databend://cloudapp:<your-password>@<your-host>:443/default?warehouse=<your-warehouse>"
)
connection = engine.connect()
```

```python
connection.execute(text("CREATE TABLE IF NOT EXISTS user (created_at Date, count Int32);"))
connection.execute(text("INSERT INTO user VALUES ('2022-04-01', 5);"))
connection.execute(text("INSERT INTO user VALUES ('2022-04-01', 3);"))
connection.execute(text("INSERT INTO user VALUES ('2022-04-03', 4);"))
connection.execute(text("INSERT INTO user VALUES ('2022-04-03', 1);"))
connection.execute(text("INSERT INTO user VALUES ('2022-04-04', 10);"))
result = connection.execute(
    text("SELECT created_at AS date, count(*) AS count FROM user GROUP BY created_at;")
)
```

```python
rows = result.fetchall()
df = pd.DataFrame(rows, columns=result.keys())
df.plot.bar(x='date', y='count')
plt.show()
```

你现在可以在笔记本中看到条形图：

![Alt text](@site/static/img/documents/BI/jupyter-bar.png)
