---
title: Language Drivers
sidebar_label: Language Drivers
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Connect applications to Databend using official drivers for **Python**, **Go**, **Java (JDBC)**, **Node.js**, and **Rust**. All drivers share the same DSN format:

- **Databend Cloud**: `databend://<user>:<pwd>@<tenant>.gw.<region>.default.databend.com:443/default?warehouse=<wh>`
- **Self-Hosted**: `databend://root:@127.0.0.1:8000/default?sslmode=disable`

## Quickstarts by Language

<Tabs groupId="driver-lang">
<TabItem value="python" label="Python" default>

Install `databend-driver` (sync + async + PEP 249) or `databend-sqlalchemy` (ORM / Superset / Jupyter). Full type mappings: [Python Driver Reference](/developer/drivers/python).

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

Implements Go's standard `database/sql` interface. Full reference: [Go Driver Reference](/developer/drivers/golang).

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

JDBC 4.0 compatible (`jdbc:databend://` URL scheme; use `?warehouse=<wh>&ssl=true` on Cloud or `?ssl=false` on local HTTP). Full reference: [JDBC Driver Reference](/developer/drivers/jdbc).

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

Native Promise/async driver with TypeScript definitions. Full reference: [Node.js Driver Reference](/developer/drivers/nodejs).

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

Async Tokio-native Rust driver. Full reference: [Rust Driver Reference](/developer/drivers/rust).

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
