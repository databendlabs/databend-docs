---
title: Connect to Databend
---

Connect to **Databend Cloud** or **Self-Hosted Databend** from the CLI, official language drivers, the HTTP Query API, BI platforms, or AI agents.

## Connection Strings (DSN) & Endpoints

| Protocol | Databend Cloud (`:443` HTTPS) | Self-Hosted (Default Ports) |
|----------|-------------------------------|-----------------------------|
| **Standard DSN** (`BendSQL`, Python, Go, Node.js, Rust) | `databend://<user>:<pwd>@<tenant>.gw.<region>.default.databend.com:443/<db>?warehouse=<wh>` | `databend://<user>:<pwd>@<host>:8000/<db>?sslmode=disable` |
| **JDBC URL** (Java, BI tools) | `jdbc:databend://<tenant>.gw.<region>.default.databend.com:443/<db>?warehouse=<wh>&ssl=true` | `jdbc:databend://<host>:8000/<db>?ssl=false` |
| **Arrow Flight SQL** | Not exposed publicly | `databend+flight://<user>:<pwd>@<host>:8900/<db>` |
| **HTTP Query API** | `POST https://<tenant>.gw.<region>.default.databend.com/v1/query/` (`X-DATABEND-WAREHOUSE: <wh>`) | `POST http://<host>:8000/v1/query/` |

- **Databend Cloud DSN**: In the [Databend Cloud console](https://app.databend.com), click **Connect** and select your database and warehouse.
- **SQL user authentication**: Authenticate with a Databend SQL user (`cloudapp` on Cloud, `root` on Self-Hosted, or a user created via [`CREATE USER`](/sql/sql-commands/ddl/user/user-create-user))—never your Cloud console login email. URL-encode special characters in passwords when embedding credentials in a DSN string.

## Connection Guides

| Method | Best For | Guide |
|--------|----------|-------|
| **BendSQL CLI** | Interactive SQL sessions, CI scripting, `PUT`/`GET` staging, and local file loads | [**BendSQL CLI**](./01-bendsql.md) |
| **Language Drivers** | Applications in **Python**, **Go**, **Java (JDBC)**, **Node.js**, and **Rust** | [**Language Drivers**](./02-drivers.md) |
| **HTTP Query API** | Driverless `POST /v1/query/` integration from cURL, webhooks, or custom tooling | [**HTTP Query API**](./03-http-api.md) |
| **BI & Notebooks** | [Grafana](/integrations/bi-and-notebooks/grafana) · [Metabase](/integrations/bi-and-notebooks/metabase) · [Superset](/integrations/bi-and-notebooks/superset) · [Tableau](/integrations/bi-and-notebooks/tableau) · [Jupyter](/integrations/bi-and-notebooks/jupyter) | [**Integrations**](/integrations) |
| **AI Agents** | [Agent Skills](/guides/ai-agents/agent-skills) · [MCP Integration](/guides/ai-agents/mcp-integration) · [Cloud API](/guides/ai-agents/cloud-api) | [**AI Agents**](/guides/ai-agents) |
