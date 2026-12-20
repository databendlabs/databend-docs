---
title: BendSQL 命令行客户端
sidebar_label: BendSQL 命令行
---

[BendSQL](https://github.com/databendlabs/bendsql) 是 Databend 官方原生 Rust 命令行客户端，适用于交互式 SQL 开发、CI/CD 批处理脚本、Stage 文件上传下载（`PUT` / `GET`）以及本地文件流式入库。

## 1. 安装 BendSQL

```bash
# 一键脚本安装（macOS 与 Linux，默认安装至 ~/.bendsql，可传 --prefix 指定目录）
curl -fsSL https://repo.databend.com/install/bendsql.sh | bash

# macOS（Homebrew）
brew install databendcloud/homebrew-tap/bendsql

# Ubuntu 22.04+ / Debian 12+
sudo curl -L -o /etc/apt/sources.list.d/databend.sources https://repo.databend.com/deb/databend.sources
sudo apt update && sudo apt install bendsql

# Rust Cargo（推荐预编译二进制 cargo binstall，或 cargo install bendsql）
cargo binstall bendsql
```

## 2. 配置 DSN 连接

推荐通过环境变量 `BENDSQL_DSN` 配置连接串，避免在命令行参数中暴露明文密码：

```bash
# 连接 Databend Cloud（在控制台 -> 连接 中直接复制）
export BENDSQL_DSN="databend://cloudapp:<password>@<tenant>.gw.<region>.default.databend.com:443/default?warehouse=<warehouse>"
bendsql

# 连接私有化部署 HTTP 端口（默认 8000）
export BENDSQL_DSN="databend://root:@127.0.0.1:8000/default?sslmode=disable"
bendsql

# 连接私有化部署 Arrow Flight SQL 端口（8900）
bendsql --dsn="databend+flight://root:@127.0.0.1:8900/default?connect_timeout=10"
```

常用 DSN 参数：`warehouse`（Cloud 计算集群名）、`sslmode=disable`（本地未开启 TLS 时必填）、`presign=auto|detect|on|off`（预签名直传开关）、`connect_timeout`、`page_request_timeout_secs`。

## 3. 脚本批处理与输出格式化

使用 `--query`（`-q`）与 `--output`（支持 `table`、`csv`、`tsv`、`ndjson`、`null`）集成到自动化脚本中：

```bash
# 执行单条查询并导出为 CSV 文件
bendsql --query="SELECT order_date, COUNT(*) AS cnt FROM orders GROUP BY 1" --output=csv > daily_orders.csv

# 通过标准输入批量执行 .sql 脚本
bendsql < migrations/001_init.sql

# 仅测量服务端执行耗时（不渲染结果行）
bendsql --query="SELECT COUNT(*) FROM hits" --output=null --time=server
```

## 4. Stage 文件传输与本地文件流式导入

```bash
# 在交互式会话中上传本地通配文件或下载整个 Stage 目录
# root@localhost:8000/default> PUT fs:///path/to/events_*.parquet @my_stage/2026/;
# root@localhost:8000/default> GET @my_stage/2026/ fs:///tmp/downloads/;

# 无需手工建 Stage，直接将本地文件流式写入目标表
bendsql \
  --query="INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=PARQUET)" \
  --data=@./events.parquet
```

> 若客户端所在机器无法直连后端对象存储，可在 `--data` 导入时附加 `--set presigned_url_disabled=1`，改由 Query 节点中转流式写入。

## 5. 交互式终端常用指令

| 指令 | 说明 |
|------|------|
| `!configs` | 查看当前终端配置（`output_format`、`show_stats`、`show_progress`、`expand`、`max_display_rows` 等） |
| `!set expand on` | 切换为纵向卡片展示（类似 `\G`），便于查看宽表字段 |
| `!set show_stats true` | 每次查询后输出耗时、扫描行数/字节数与吞吐率 |
| `!set display_pretty_sql true` | 执行前自动美化格式化多行 SQL |
| `!exit` / `Ctrl+D` | 退出终端 |
