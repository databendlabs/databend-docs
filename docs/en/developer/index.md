---
title: Developer Resources
sidebar_position: -2
---

# Developer Resources

Build applications with Databend using official drivers, REST APIs, and engine architecture references.

## Drivers

Connect to Databend using native drivers for popular programming languages. All drivers support both Databend Cloud and self-hosted deployments.

| Language | Package | Key Features | Documentation |
|----------|---------|--------------|---------------|
| **Go** | [databend-go](https://github.com/databendlabs/databend-go) | Standard `database/sql` interface, connection pooling | [View Guide](00-drivers/00-golang.md) |
| **Python** | [databend-driver](https://pypi.org/project/databend-driver/) | Sync/async support, SQLAlchemy dialect | [View Guide](00-drivers/01-python.md) |
| **Node.js** | [databend-driver](https://www.npmjs.com/package/databend-driver) | TypeScript support, Promise-based API | [View Guide](00-drivers/02-nodejs.md) |
| **Java** | [databend-jdbc](https://github.com/databendcloud/databend-jdbc) | JDBC 4.0 compatible, prepared statements | [View Guide](00-drivers/03-jdbc.md) |
| **Rust** | [databend-driver](https://github.com/databendlabs/BendSQL/tree/main/driver) | Async/await support, type-safe queries | [View Guide](00-drivers/04-rust.md) |

## APIs

| API | Description | Use Cases |
|-----|-------------|-----------|
| [HTTP API](10-apis/http.md) | RESTful interface for SQL execution and session queries | Custom drivers, direct SQL execution |
| [Cloud API for Agents](/guides/ai-agents/cloud-api) | REST endpoints for Cloud queries, warehouses, tasks, and metrics | AI agents, CI/CD, control-plane automation |

## Architecture & Internals

- **[How Databend Works](15-architecture/index.md)** - Deep dives into the Fuse storage engine, cost-based optimizer, `VARIANT` binary encoding, and zero-copy data sharing.

## Development Tools

- **[BendSQL CLI](/guides/connect/bendsql)** - Official command-line client for Databend
- **[Databend Cloud Console](/guides/cloud/resources/worksheet)** - Web-based SQL worksheet and management UI
