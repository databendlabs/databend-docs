---
title: 生态集成
sidebar_label: 生态集成
slug: /
---

通过命令行工具、AI 智能体、应用开发驱动、实时数据同步组件与 BI 平台连接 **Databend Cloud** 或**私有化部署 Databend**。

## 连接字符串（DSN）

| 部署形态 | 格式 |
|----------|------|
| **Databend Cloud** | `databend://<用户>:<密码>@<租户>.gw.<区域>.default.databend.com:443/<数据库>?warehouse=<计算集群>` |
| **私有化部署** | `databend://<用户>:<密码>@<主机>:<端口>/<数据库>?sslmode=disable` |

## AI 智能体

| 方式 | 说明 | |
|------|------|:---:|
| **Agent 运维技能** | 官方 `databend-cloud` 技能，支持 SQL 查询、慢查询诊断与计算集群管理 | [→ 指南](/guides/ai-agents/agent-skills) |
| **MCP 客户端接入** | 在 Claude Code、Cursor、Codex、Gemini CLI、VS Code 中直连（含沙箱安全模式） | [→ 指南](/guides/ai-agents/mcp-integration) |
| **Cloud 管控接口** | 面向智能体的查询、计算集群、任务与数据集成 REST 接口 | [→ 指南](/guides/ai-agents/cloud-api) |

## 命令行与应用开发驱动

| 工具 / 语言 | 说明 | |
|-------------|------|:---:|
| **BendSQL 命令行** | Databend 官方原生命令行客户端，轻量高速、支持脚本化 | [→ 指南](/guides/connect/bendsql) |
| **Python** | `databend-driver`, `databend-sqlalchemy` | [→ 指南](/developer/drivers/python) |
| **Go** | `databend-go`（标准 `database/sql` 接口） | [→ 指南](/developer/drivers/golang) |
| **Java / JDBC** | `databend-jdbc` | [→ 指南](/developer/drivers/jdbc) |
| **Node.js** | `databend-driver`（TypeScript / Promise 接口） | [→ 指南](/developer/drivers/nodejs) |
| **Rust** | `databend-driver` | [→ 指南](/developer/drivers/rust) |

## 数据同步与 ETL 工具

| 工具 | 适用场景 | |
|------|----------|:---:|
| **Cloud 数据集成** | 托管同步 S3、SQS、MySQL、PostgreSQL、TiDB 与 Kafka 数据 | [→ 指南](/guides/cloud/data-integration) |
| **Kafka** | 实时流式数据摄入 | [→ 指南](./02-data-ingestion/kafka.md) |
| **Airbyte** | 覆盖 300+ 数据源的开源 ELT | [→ 指南](./02-data-ingestion/airbyte.md) |
| **dbt** | 基于 SQL 的数仓建模与转换 | [→ 指南](./02-data-ingestion/dbt.md) |
| **Debezium** | 业务库 CDC 变更捕获 | [→ 指南](./02-data-ingestion/debezium.md) |
| **Flink CDC** | MySQL / PostgreSQL / Oracle 实时整库与增量同步 | [→ 指南](/tutorials/migrate/migrating-from-mysql-with-flink-cdc) |
| **Vector** | 高吞吐日志与指标采集管道 | [→ 指南](./02-data-ingestion/vector.md) |
| **Airflow** | 使用 Python DAG 定时编排 S3 到 Databend 的数据导入工作流 | [→ 指南](./02-data-ingestion/workflow-airflow.md) |

## BI 与笔记本

| 工具 | 适用场景 | |
|------|----------|:---:|
| **Grafana** | 实时监控与时序可视化仪表盘 | [→ 指南](./03-bi-and-notebooks/grafana.md) |
| **Metabase** | 自助式 BI 与业务看板 | [→ 指南](./03-bi-and-notebooks/metabase.md) |
| **Superset** | 开源 BI 与交互式 SQL 探索 | [→ 指南](./03-bi-and-notebooks/superset.md) |
| **Tableau** | 企业级 BI 报表分析 | [→ 指南](./03-bi-and-notebooks/tableau.md) |
| **Jupyter** | Python Notebook 数据分析 | [→ 指南](./03-bi-and-notebooks/jupyter.md) |
