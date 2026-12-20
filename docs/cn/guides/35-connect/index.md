---
title: 连接与驱动
sidebar_label: 连接与驱动
---

使用统一的 DSN 连接串或 HTTP 接口，从命令行、应用开发驱动、HTTP 查询接口、BI 平台或 AI 智能体连接 **Databend Cloud** 与**私有化部署 Databend**。

## 连接串（DSN）与协议端口

| 协议 | Databend Cloud（`:443` HTTPS） | 私有化部署（默认端口） |
|------|--------------------------------|------------------------|
| **标准 DSN**（`BendSQL`、Python、Go、Node.js、Rust） | `databend://<user>:<pwd>@<tenant>.gw.<region>.default.databend.com:443/<db>?warehouse=<wh>` | `databend://<user>:<pwd>@<host>:8000/<db>?sslmode=disable` |
| **JDBC URL**（Java、BI 工具） | `jdbc:databend://<tenant>.gw.<region>.default.databend.com:443/<db>?warehouse=<wh>&ssl=true` | `jdbc:databend://<host>:8000/<db>?ssl=false` |
| **Arrow Flight SQL** | 公网不直接暴露 | `databend+flight://<user>:<pwd>@<host>:8900/<db>` |
| **HTTP 查询接口** | `POST https://<tenant>.gw.<region>.default.databend.com/v1/query/`（`X-DATABEND-WAREHOUSE: <wh>`） | `POST http://<host>:8000/v1/query/` |

- **获取 Cloud 连接串**：登录 Databend Cloud 控制台，点击 **连接（Connect）** 并选择数据库与计算集群即可复制 DSN。
- **SQL 账号认证**：请使用 SQL 数据库用户（Cloud 默认 `cloudapp`、私有化默认 `root`，或通过 [`CREATE USER`](/sql/sql-commands/ddl/user/user-create-user) 创建的用户），**不能**使用登录 Cloud 控制台的注册邮箱。密码含特殊字符拼入 DSN URI 时需做 URL 编码。

## 连接方式导航

| 方式 | 适用场景 | 指南 |
|------|----------|------|
| **BendSQL 命令行** | 交互式 SQL 终端、CI 批处理脚本、Stage 文件 `PUT`/`GET` 与本地流式导入 | [**BendSQL 命令行**](./01-bendsql.md) |
| **应用开发驱动** | **Python**、**Go**、**Java (JDBC)**、**Node.js** 与 **Rust** 业务应用开发 | [**应用开发驱动**](./02-drivers.md) |
| **HTTP 查询接口** | 免驱动通过 `POST /v1/query/` 在脚本、Webhook 或自研平台中执行 SQL | [**HTTP 查询接口**](./03-http-api.md) |
| **BI 看板与 Notebook** | [Grafana](/integrations/bi-and-notebooks/grafana) · [Metabase](/integrations/bi-and-notebooks/metabase) · [Superset](/integrations/bi-and-notebooks/superset) · [Tableau](/integrations/bi-and-notebooks/tableau) · [Jupyter](/integrations/bi-and-notebooks/jupyter) | [**生态集成**](/integrations) |
| **AI 智能体** | [Agent 运维技能](/guides/ai-agents/agent-skills) · [MCP 客户端接入](/guides/ai-agents/mcp-integration) · [Cloud 管控接口](/guides/ai-agents/cloud-api) | [**AI 智能体**](/guides/ai-agents) |
