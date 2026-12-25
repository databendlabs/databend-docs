---
title: "Python: Databend Cloud with SQLAlchemy"
---

In this tutorial, we'll walk you through how to use the `databend-sqlalchemy` library to connect to Databend Cloud, create a table, insert data, and query results using Python.

## Before You Start

Before you start, make sure you have successfully created a warehouse and obtained the connection information. For how to do that, see [Connecting to a Warehouse](/guides/cloud/resources/warehouses#connecting-to-a-warehouse).

## Step 1: Install Dependencies with pip

```shell
pip install databend-sqlalchemy
```

## Step 2: Connect with databend_sqlalchemy

1. Copy and paste the following code to the file `main.py`:

```python
from sqlalchemy import create_engine, text

# Replace the placeholders with your Databend Cloud credentials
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

2. Run `python main.py`:

```bash
python main.py
[(1, 'zz')]
```
