---
title: Drivers
---

Databend provides official drivers for multiple programming languages, enabling you to connect and interact with Databend from your applications.

## Quick Start

1. **Choose your language** - Select from Python, Go, Node.js, Java, or Rust
2. **Get your connection string** - Use the DSN format below
3. **Install and connect** - Follow the driver-specific documentation

## Connection String (DSN)

Python, Go, Node.js, and Rust drivers use the `databend://` DSN (Data Source Name) format:

```
databend://user:pwd@host[:port]/[database][?sslmode=disable][&arg1=value1]
```

The Java (JDBC) driver uses the `jdbc:databend://` URL format:

```
jdbc:databend://<host>[:port]/<db>[?ssl=false][&arg1=value1]
```

> The `user:pwd` refers to SQL users in Databend. See [CREATE USER](/sql/sql-commands/ddl/user/user-create-user) to create users and grant privileges.

### Connection Examples

| Deployment         | DSN (Python / Go / Node.js / Rust)                       | JDBC URL (Java)                                                  |
| ------------------ | -------------------------------------------------------- | ---------------------------------------------------------------- |
| **Self-hosted**    | `databend://user:pwd@host:8000/database?sslmode=disable` | `jdbc:databend://<host>:8000/<db>?ssl=false`                     |
| **Databend Cloud** | `databend://user:pwd@host:443/database?warehouse=wh`     | `jdbc:databend://<host>:443/<db>?warehouse=<warehouse>&ssl=true` |

### Parameters Reference

| Parameter   | Description       | Self-hosted          | Databend Cloud | Example                 |
| ----------- | ----------------- | -------------------- | -------------- | ----------------------- |
| `sslmode`   | SSL mode (DSN)    | `disable` (required) | Not used       | `?sslmode=disable`      |
| `ssl`       | SSL mode (JDBC)   | `false`              | `true`         | `?ssl=false` / `?ssl=true` |
| `warehouse` | Warehouse name    | Not used             | Required       | `?warehouse=compute_wh` |

> **Databend Cloud**: [Get connection info →](/guides/cloud/resources/warehouses#obtaining-connection-information)

## Available Drivers

| Language                | Package                                     | Key Features                                                                  |
| ----------------------- | ------------------------------------------- | ----------------------------------------------------------------------------- |
| **[Python](drivers/python)**  | `databend-driver`<br/>`databend-sqlalchemy` | • Sync/async support<br/>• SQLAlchemy dialect<br/>• PEP 249 compatible        |
| **[Go](drivers/golang)**      | `databend-go`                               | • database/sql interface<br/>• Connection pooling<br/>• Bulk operations       |
| **[Node.js](drivers/nodejs)** | `databend-driver`                           | • TypeScript support<br/>• Promise-based API<br/>• Streaming results          |
| **[Java](drivers/jdbc)**      | `databend-jdbc`                             | • JDBC 4.0 compatible<br/>• Connection pooling<br/>• Prepared statements      |
| **[Rust](drivers/rust)**      | `databend-driver`                           | • Async/await support<br/>• Type-safe queries<br/>• Zero-copy deserialization |
