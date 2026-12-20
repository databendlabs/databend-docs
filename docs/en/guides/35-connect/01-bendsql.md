---
title: BendSQL CLI
sidebar_label: BendSQL CLI
---

[BendSQL](https://github.com/databendlabs/bendsql) is Databend's official Rust command-line client for interactive SQL sessions, CI/CD scripting, stage file management (`PUT` / `GET`), and local file streaming loads.

## 1. Install BendSQL

```bash
# Shell installer (macOS & Linux — installs to ~/.bendsql or custom --prefix)
curl -fsSL https://repo.databend.com/install/bendsql.sh | bash

# macOS (Homebrew)
brew install databendcloud/homebrew-tap/bendsql

# Ubuntu 22.04+ / Debian 12+
sudo curl -L -o /etc/apt/sources.list.d/databend.sources https://repo.databend.com/deb/databend.sources
sudo apt update && sudo apt install bendsql

# Rust Cargo (pre-built binary via cargo-binstall, or cargo install bendsql)
cargo binstall bendsql
```

## 2. Connect via DSN or Flags

Export `BENDSQL_DSN` (or pass `--dsn`) so credentials are not exposed in process arguments:

```bash
# Databend Cloud (copy from Console -> Connect)
export BENDSQL_DSN="databend://cloudapp:<password>@<tenant>.gw.<region>.default.databend.com:443/default?warehouse=<warehouse>"
bendsql

# Self-Hosted HTTP API (default port 8000)
export BENDSQL_DSN="databend://root:@127.0.0.1:8000/default?sslmode=disable"
bendsql

# Self-Hosted Arrow Flight SQL (port 8900)
bendsql --dsn="databend+flight://root:@127.0.0.1:8900/default?connect_timeout=10"
```

Common DSN query parameters: `warehouse` (Cloud), `sslmode=disable` (local HTTP), `presign=auto|detect|on|off` (presigned stage transfers), `connect_timeout`, and `page_request_timeout_secs`.

## 3. Non-Interactive Scripting & Output Formats

Use `--query` (`-q`) and `--output` (`table`, `csv`, `tsv`, `ndjson`, `null`) in shell scripts and automation pipelines:

```bash
# Run a single query and format output as CSV or NDJSON
bendsql --query="SELECT order_date, COUNT(*) AS cnt FROM orders GROUP BY 1" --output=csv > daily_orders.csv

# Execute a .sql migration script from stdin
bendsql < migrations/001_init.sql

# Benchmark query execution time without rendering output rows
bendsql --query="SELECT COUNT(*) FROM hits" --output=null --time=server
```

## 4. Stage Uploads & Direct Local File Loading

```bash
# Inside an interactive bendsql session: upload or download stage files
# root@localhost:8000/default> PUT fs:///path/to/events_*.parquet @my_stage/2026/;
# root@localhost:8000/default> GET @my_stage/2026/ fs:///tmp/downloads/;

# Stream a local file directly into a table without creating a stage
bendsql \
  --query="INSERT INTO events FROM @_databend_load FILE_FORMAT=(TYPE=PARQUET)" \
  --data=@./events.parquet
```

> If your client machine cannot reach backend object storage directly during `--data` loads, add `--set presigned_url_disabled=1` so data streams through the Query node.

## 5. Interactive REPL Commands

| Command | Purpose |
|---------|---------|
| `!configs` | Show active REPL settings (`output_format`, `show_stats`, `show_progress`, `expand`, `max_display_rows`) |
| `!set expand on` | Switch to vertical record display (`\G`-style) for wide tables |
| `!set show_stats true` | Print execution latency, scanned rows/bytes, and throughput after each query |
| `!set display_pretty_sql true` | Format multi-line SQL statements before execution |
| `!exit` / `Ctrl+D` | Quit BendSQL |
