---
title: "SQLAlchemy 开发 (Cloud)"
sidebar_label: "SQLAlchemy 开发 (Cloud)"
---

本教程将演示如何借助 `databend-sqlalchemy` 连接 Databend Cloud，并使用 Python 创建表、插入数据与查询结果。

## 开始之前

请确保已创建计算集群并获取连接信息，详见[连接计算集群](/guides/cloud/resources/warehouses#connecting)。

## 步骤 1：使用 pip 安装依赖

```shell
pip install databend-sqlalchemy
```

## 步骤 2：通过 databend_sqlalchemy 连接

1. 将以下代码保存为 `main.py`：

```python
from sqlalchemy import create_engine, text

# 将占位符替换为你的 Databend Cloud 连接信息
username = "cloudapp"
password = "<your-password>"
host = "<your-host>:443"
database = "default"
warehouse = "<your-warehouse>"

engine = create_engine(
    f"databend://{username}:{password}@{host}/{database}?warehouse={warehouse}"
)
with engine.connect() as conn:
    conn.execute(text("DROP TABLE IF EXISTS data"))
    conn.execute(text("CREATE TABLE IF NOT EXISTS data (Col1 TINYINT, Col2 VARCHAR)"))
    conn.execute(text("INSERT INTO data VALUES (1, 'zz')"))
    res = conn.execute(text("SELECT * FROM data"))
    print(res.fetchall())
```

2. 执行 `python main.py`：

```bash
python main.py
[(1, 'zz')]
```
