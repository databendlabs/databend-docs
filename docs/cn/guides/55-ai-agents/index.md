---
title: AI 智能体
sidebar_label: AI 智能体
---

将 AI 智能体（Agent）接入 Databend，基于最新业务数据执行分析与混合检索、在零拷贝克隆沙箱中安全验证数据变更、诊断慢查询、管理计算集群或构建 RAG 文档解析流水线。

## 选择接入方式

| 指南 | 适用范围 | 适用场景 |
|------|----------|----------|
| [**Agent 运维技能**](./01-agent-skills.md) | Databend Cloud | 一条提示词安装 `databend-cloud` 技能，完成 SQL 查询、慢查询诊断、日志排查与计算集群管理 |
| [**MCP 客户端接入**](./02-mcp-integration.md) | Cloud 与私有化部署 | 在 Claude Code、Cursor、Codex、Gemini CLI、VS Code 中通过托管 OAuth MCP 或本地 `mcp-databend` 沙箱安全模式直连 |
| [**Cloud 管控接口**](./03-cloud-api/index.md) | Databend Cloud | 通过 REST API 自动化执行查询、管理计算集群、数据源、同步任务与账单 |
| [**外部 AI 函数**](./05-external-functions.md) | Cloud 与私有化部署 | 通过 Arrow Flight 在 SQL 中调用自定义 Python / GPU 推理模型 |
| [**文档解析流水线**](./06-document-pipeline.md) | Cloud 与私有化部署 | 使用 `COPY INTO` + `Stream` + `Task` 将对象存储中的 PDF/图片自动解析为全文倒排索引与向量索引 |

## 面向 AI 智能体的安全隔离与可审计能力

Databend 在内核层直接提供数据隔离、最小权限控制与全量 SQL 审计能力，让智能体安全操作生产数仓：

| 核心能力 | 内核机制 | 相关指南 |
|----------|----------|----------|
| **零拷贝沙箱与无损回滚** | `<1s` 零拷贝克隆百亿行生产表（`CLONE`），隔离验证变更后通过 `SWAP WITH` 原子上线，或利用 Time Travel 无损恢复任意历史快照 | [零拷贝克隆](/guides/data-management/zero-copy-clone) · [历史快照与恢复](/guides/data-management/time-travel) |
| **动态数据脱敏与行级隔离** | 动态数据脱敏与行级访问控制对所有查询强制生效，并在克隆表上自动继承，防止敏感字段暴露给大模型上下文 | [动态数据脱敏](/guides/security/masking-policy) · [行级访问控制](/guides/security/row-access-policy) |
| **最小权限与出站网络管控** | 细粒度角色授权（`RBAC`）、IP 访问控制（`Network Policy`），以及通过 SQL 严格限定 Python / 外部 UDF 允许访问的出站主机与端口 | [访问控制](/guides/security/access-control) · [网络访问控制](/guides/security/network-policy) · [UDF 出站网络控制](/guides/security/external-access-integration) |
| **全量 SQL 审计与数据血缘** | 用 SQL 实时追溯每条查询、读写列明细（`access_history`）、算子执行耗时（`profile_history`）与列级上下游血缘（`GET_LINEAGE`） | [SQL 审计日志](/guides/security/audit-trail) · [数据血缘](/guides/data-management/data-lineage) |
| **控制台助手与 `llms.txt`** | 控制台内置 [**Cloud 智能助手**](/guides/cloud/cloud-agent)，并提供面向大模型优化的全站文档索引 **`/llms.txt`** | [Cloud 智能助手](/guides/cloud/cloud-agent) · [`llms.txt`](https://docs.databend.cn/llms.txt) |
