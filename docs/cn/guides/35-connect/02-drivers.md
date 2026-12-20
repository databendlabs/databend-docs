---
title: 应用开发驱动
sidebar_label: 应用开发驱动
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

使用官方 **Python**、**Go**、**Java (JDBC)**、**Node.js** 与 **Rust** 驱动将业务应用接入 Databend。所有语言驱动共用同一套 DSN 连接串：

- **Databend Cloud**：`databend://<user>:<pwd>@<tenant>.gw.<region>.default.databend.com:443/default?warehouse=<wh>`
- **私有化部署**：`databend://root:@127.0.0.1:8000/default?sslmode=disable`

## 各语言快速上手

<Tabs groupId="driver-lang">
<TabItem value="python" label="Python" default>

支持 `databend-driver`（同步 / 异步 / PEP 249）与 `databend-sqlalchemy`（ORM / Superset / Jupyter）。完整类型映射见 [Python 驱动参考](/developer/drivers/python)。

```bash
pip install databend-driver
```

```python
import os
from databend_driver import BlockingDatabendClient

client = BlockingDatabendClient(os.environ["DATABEND_DSN"])
cursor = client.cursor()

cursor.execute("CREATE TABLE IF NOT EXISTS events (id INT, name STRING)")
cursor.execute("INSERT INTO events VALUES (?, ?)", (1, "signup"))
cursor.execute("SELECT id, name FROM events")
for row in cursor.fetchall():
    print(row["id"], row["name"])
cursor.close()
```

</TabItem>
<TabItem value="go" label="Go">

完整兼容 Go 标准库 `database/sql` 接口。详见 [Go 驱动参考](/developer/drivers/golang)。

```bash
go get github.com/databendlabs/databend-go
```

```go
package main

import (
    "database/sql"
    "fmt"
    "log"
    "os"
    _ "github.com/databendlabs/databend-go"
)

func main() {
    db, err := sql.Open("databend", os.Getenv("DATABEND_DSN"))
    if err != nil { log.Fatal(err) }
    defer db.Close()

    _, _ = db.Exec("CREATE TABLE IF NOT EXISTS events (id INT, name STRING)")
    _, _ = db.Exec("INSERT INTO events VALUES (?, ?)", 1, "signup")

    var id int
    var name string
    if err := db.QueryRow("SELECT id, name FROM events WHERE id = ?", 1).Scan(&id, &name); err != nil {
        log.Fatal(err)
    }
    fmt.Println(id, name)
}
```

</TabItem>
<TabItem value="java" label="Java (JDBC)">

兼容 JDBC 4.0（Cloud 请使用 `jdbc:databend://...:443/<db>?warehouse=<wh>&ssl=true`，本地 HTTP 使用 `:8000/<db>?ssl=false`）。详见 [JDBC 驱动参考](/developer/drivers/jdbc)。

```xml
<dependency>
    <groupId>com.databend</groupId>
    <artifactId>databend-jdbc</artifactId>
    <version>0.4.1</version>
</dependency>
```

```java
import java.sql.*;

try (Connection conn = DriverManager.getConnection(System.getenv("DATABEND_JDBC_URL"));
     Statement stmt = conn.createStatement()) {
    stmt.execute("CREATE TABLE IF NOT EXISTS events (id INT, name STRING)");
    try (PreparedStatement ps = conn.prepareStatement("INSERT INTO events VALUES (?, ?)")) {
        ps.setInt(1, 1);
        ps.setString(2, "signup");
        ps.executeUpdate();
    }
    try (ResultSet rs = stmt.executeQuery("SELECT id, name FROM events")) {
        while (rs.next()) {
            System.out.println(rs.getInt("id") + ": " + rs.getString("name"));
        }
    }
}
```

</TabItem>
<TabItem value="nodejs" label="Node.js / TypeScript">

内置 TypeScript 类型定义与 Promise 异步流式读取接口。详见 [Node.js 驱动参考](/developer/drivers/nodejs)。

```bash
npm install databend-driver
```

```javascript
const { Client } = require("databend-driver");

async function main() {
  const client = new Client(process.env.DATABEND_DSN);
  const conn = await client.getConn();
  await conn.exec("CREATE TABLE IF NOT EXISTS events (id INT, name STRING)");
  await conn.exec("INSERT INTO events VALUES (?, ?)", [1, "signup"]);

  const rows = await conn.queryIter("SELECT id, name FROM events");
  for await (const row of rows) {
    console.log(row.values());
  }
  await conn.close();
}
main();
```

</TabItem>
<TabItem value="rust" label="Rust">

原生 Tokio 异步强类型驱动。详见 [Rust 驱动参考](/developer/drivers/rust)。

```toml
[dependencies]
databend-driver = "0.30"
tokio = { version = "1", features = ["full"] }
tokio-stream = "0.1"
```

```rust
use databend_driver::Client;
use tokio_stream::StreamExt;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = Client::new(std::env::var("DATABEND_DSN")?);
    let conn = client.get_conn().await?;
    conn.exec("CREATE TABLE IF NOT EXISTS events (id INT, name VARCHAR)").await?;
    conn.exec("INSERT INTO events VALUES (1, 'signup')").await?;

    let mut rows = conn.query_iter("SELECT id, name FROM events").await?;
    while let Some(row) = rows.next().await {
        let (id, name): (i32, String) = row?.try_into()?;
        println!("{id}: {name}");
    }
    Ok(())
}
```

</TabItem>
</Tabs>
