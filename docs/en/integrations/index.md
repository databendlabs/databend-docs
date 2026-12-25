---
title: Integrations
slug: /
---

# Integrations

Connect SQL clients, AI agents, language drivers, ingestion pipelines, and BI tools to **Databend Cloud** or **self-hosted Databend**.

## Connection Strings

| Deployment | Format |
|------------|--------|
| **Databend Cloud** | `databend://<user>:<password>@<tenant>.gw.<region>.default.databend.com:443/<database>?warehouse=<warehouse>` |
| **Self-Hosted** | `databend://<user>:<password>@<host>:<port>/<database>?sslmode=disable` |

## AI Agents

| Integration | Description | |
|-------------|-------------|:---:|
| **Agent Skills** | Official `databend-cloud` skill for SQL, diagnostics, and warehouse ops | [→ Guide](/guides/ai-agents/agent-skills) |
| **MCP Integration** | Connect Claude Code, Cursor, Codex, Gemini CLI, or VS Code with safe mode | [→ Guide](/guides/ai-agents/mcp-integration) |
| **Cloud API for Agents** | REST endpoints for queries, warehouses, tasks, and data integration | [→ Guide](/guides/ai-agents/cloud-api) |

## CLI & Language Drivers

| Tool / Language | Description | |
|-----------------|-------------|:---:|
| **BendSQL** | Official CLI for Databend—fast, lightweight, and scriptable | [→ Guide](/guides/connect/bendsql) |
| **Python** | `databend-driver`, `databend-sqlalchemy` | [→ Guide](/developer/drivers/python) |
| **Go** | `databend-go` (`database/sql`) | [→ Guide](/developer/drivers/golang) |
| **Java / JDBC** | `databend-jdbc` | [→ Guide](/developer/drivers/jdbc) |
| **Node.js** | `databend-driver` (TypeScript / Promise API) | [→ Guide](/developer/drivers/nodejs) |
| **Rust** | `databend-driver` | [→ Guide](/developer/drivers/rust) |

## Data Ingestion & CDC

| Tool | Use Case | |
|------|----------|:---:|
| **Cloud Data Integration** | Managed sync from S3, SQS, MySQL, PostgreSQL, TiDB, and Kafka | [→ Guide](/guides/cloud/data-integration) |
| **Kafka** | Real-time streaming ingestion | [→ Guide](./02-data-ingestion/kafka.md) |
| **Airbyte** | ELT connectors from 300+ sources | [→ Guide](./02-data-ingestion/airbyte.md) |
| **dbt** | SQL transformation models in Databend | [→ Guide](./02-data-ingestion/dbt.md) |
| **Debezium** | Change data capture via Kafka | [→ Guide](./02-data-ingestion/debezium.md) |
| **Flink CDC** | Real-time MySQL / PostgreSQL / Oracle CDC | [→ Guide](/tutorials/migrate/migrating-from-mysql-with-flink-cdc) |
| **Vector** | High-throughput log and metrics pipelines | [→ Guide](./02-data-ingestion/vector.md) |
| **Airflow** | Scheduled Python DAG workflows loading S3 files into Databend | [→ Guide](./02-data-ingestion/workflow-airflow.md) |

## BI & Notebooks

| Tool | Best For | |
|------|----------|:---:|
| **Grafana** | Real-time observability and time-series dashboards | [→ Guide](./03-bi-and-notebooks/grafana.md) |
| **Metabase** | Self-service BI dashboards | [→ Guide](./03-bi-and-notebooks/metabase.md) |
| **Superset** | Open-source BI and SQL exploration | [→ Guide](./03-bi-and-notebooks/superset.md) |
| **Tableau** | Enterprise BI and visual analytics | [→ Guide](./03-bi-and-notebooks/tableau.md) |
| **Jupyter** | Python notebooks and interactive analysis | [→ Guide](./03-bi-and-notebooks/jupyter.md) |
