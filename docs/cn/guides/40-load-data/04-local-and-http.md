---
title: 本地与 HTTP 导入
sidebar_label: 本地与 HTTP 导入
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

使用 `@_databend_load` 占位符将本地文件或应用内存缓冲直接流式导入 Databend（无需手工建 Stage），或通过 `COPY INTO` 直接拉取远程 HTTPS 文件。

## 1. 本地文件与内存流式导入（`@_databend_load`） {/* #local-and-http */}

客户端默认通过临时预签名 URL 直传对象存储并原子提交（若客户端网络无法直连对象存储，在 BendSQL 中附加 `--set presigned_url_disabled=1` 即可由 Query 节点中转）：

<Tabs groupId="local-load">
<TabItem value="bendsql" label="BendSQL CLI" default>

```bash
# 直接流式加载本地 Parquet 文件
bendsql \
  --query="INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=PARQUET)" \
  --data=@./events.parquet

# 将本地 CSV 指定列映射写入目标表
bendsql \
  --query="INSERT INTO books (title, author, year) FROM @_databend_load FILE_FORMAT=(TYPE=CSV SKIP_HEADER=1)" \
  --data=@./books.csv
```

</TabItem>
<TabItem value="python" label="Python 驱动">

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

## 2. 拉取远程 HTTP / HTTPS 文件

`COPY INTO` 支持直接拉取公开或预签名 HTTPS 地址，并在 HTTP/HTTPS URL 上支持 `{a,b,c}` 集合通配与 `[001-010]` 数值区间通配：

```sql
-- 拉取单个远程文件
COPY INTO events
FROM 'https://example.com/datasets/events_2026.parquet'
FILE_FORMAT = (TYPE = PARQUET);

-- 使用数值区间通配批量拉取一组远程文件（仅 HTTP/HTTPS URL 支持）
COPY INTO events
FROM 'https://example.com/datasets/events_[001-010].csv.gz'
FILE_FORMAT = (TYPE = CSV COMPRESSION = GZIP SKIP_HEADER = 1);
```

## 3. 高吞吐写入建议

- **攒批提交**：每次写入提交都会在对象存储上生成不可变的 Parquet 数据块与快照。请按 **≥ 10,000 行/批**（或单文件 **50～200 MB** 压缩 Parquet/NDJSON）攒批写入，避免高频单行 `INSERT VALUES` 循环。
- **优先选用 Parquet**：免去文本分词解析开销，入库吞吐通常比未压缩 CSV 快 3～5 倍。
