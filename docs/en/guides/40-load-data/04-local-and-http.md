---
title: Local & HTTP Load
sidebar_label: Local & HTTP Load
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Stream local files or application memory buffers directly into Databend with `@_databend_load` (no manual stage required), or load remote files over HTTPS with `COPY INTO`.

## 1. Stream Local Files & Buffers (`@_databend_load`) {/* #local-and-http */}

Clients upload via a temporary presigned URL directly to object storage and commit atomically (add `--set presigned_url_disabled=1` in BendSQL if the client cannot reach object storage directly):

<Tabs groupId="local-load">
<TabItem value="bendsql" label="BendSQL CLI" default>

```bash
# Load all columns from a local Parquet file
bendsql \
  --query="INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=PARQUET)" \
  --data=@./events.parquet

# Map specific columns from a local CSV file
bendsql \
  --query="INSERT INTO books (title, author, year) FROM @_databend_load FILE_FORMAT=(TYPE=CSV SKIP_HEADER=1)" \
  --data=@./books.csv
```

</TabItem>
<TabItem value="python" label="Python Driver">

```python
import os
from databend_driver import BlockingDatabendClient

client = BlockingDatabendClient(os.environ["DATABEND_DSN"])
conn = client.get_conn()
progress = conn.load_file(
    "INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=PARQUET)",
    "./events.parquet",
)
print(progress)
conn.close()
```

</TabItem>
<TabItem value="java" label="Java (JDBC)">

```java
import com.databend.jdbc.DatabendConnection;
import java.io.File;
import java.io.FileInputStream;
import java.sql.Connection;
import java.sql.DriverManager;

File file = new File("./events.csv");
try (Connection conn = DriverManager.getConnection(System.getenv("DATABEND_JDBC_URL"));
     FileInputStream fis = new FileInputStream(file)) {
    DatabendConnection dbConn = conn.unwrap(DatabendConnection.class);
    dbConn.loadStreamToTable(
        "INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=CSV SKIP_HEADER=1)",
        fis,
        file.length(),
        DatabendConnection.LoadMethod.Stage
    );
}
```

</TabItem>
</Tabs>

## 2. Load Remote HTTP / HTTPS URLs

`COPY INTO` can pull directly from public or presigned HTTPS endpoints, supporting `{a,b,c}` set globs and `[001-010]` numeric range globs:

```sql
-- Single remote file
COPY INTO events
FROM 'https://example.com/datasets/events_2026.parquet'
FILE_FORMAT = (TYPE = PARQUET);

-- Multi-file numeric range glob (supported on HTTP/HTTPS URLs)
COPY INTO events
FROM 'https://example.com/datasets/events_[001-010].csv.gz'
FILE_FORMAT = (TYPE = CSV COMPRESSION = GZIP SKIP_HEADER = 1);
```

## 3. Write Throughput Best Practices

- **Batch writes**: Each committed write creates an immutable Parquet block and snapshot on object storage. Batch **≥ 10,000 rows** (or **50–200 MB** compressed Parquet/NDJSON) rather than running single-row `INSERT VALUES` loops.
- **Prefer Parquet**: Avoids text parsing overhead and delivers 3–5× higher write throughput than uncompressed CSV.
