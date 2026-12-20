---
title: Cloud 管控接口（Cloud API）
sidebar_label: Cloud 管控接口
description: 使用账号 API Token 以编程方式调用 Databend Cloud SQL 与控制台管理接口。
---

import DetailsWrap from '@site/src/components/DetailsWrap';

使用账号 API Token 即可在 Agent 或脚本中执行 SQL、检索查询历史与剖析（Profile）、查看计算集群与目录元数据、编排数据集成任务、查询账单及处理工单（**仅适用于 Databend Cloud**）。

## 认证与基础域名 {/* #authentication */}

| 配置项 | 值 / 请求头 | 说明 |
|--------|-------------|------|
| **API 域名** | `https://api.databend.com`（国际站） · `https://api.databend.cn`（中国站） | 所有请求均需使用 HTTPS |
| **API Token** | `X-DATABENDCLOUD-TOKEN: <token>` | 必填。在控制台 **账号 API Token → 访问令牌** 中生成 |
| **组织 ID** | `X-DATABENDCLOUD-ORG: <orgSlug>` | `/v1/query` 必填；其他接口可选（传入时须与路径/请求体中的 `orgSlug` 一致，可通过 **管理 → 组织信息** 或 `GET /api/v1/my/orgs` 获取） |
| **计算集群** | `X-DATABENDCLOUD-WAREHOUSE: <name>` | 仅 `/v1/query` 使用（默认：`default`） |

- **请勿同时携带多种凭证**：携带 `X-DATABENDCLOUD-TOKEN` 时不要同时发送 `Authorization` 头或 Cookie，否则请求会被拒绝。
- Token 继承账号在组织内的当前角色权限，并对全部接口强制校验 Token 的 **IP 白名单**。
- 响应中的结构化密钥字段统一脱敏为 `******`（查询历史与任务中的原始 SQL 文本**不会**脱敏）。未开放给 API Token 的控制台接口返回 HTTP `403`。

```bash
curl -s -X POST 'https://api.databend.com/api/v2/data-integration/datasources' \
  -H 'X-DATABENDCLOUD-TOKEN: <api-token>' \
  -H 'Content-Type: application/json' \
  -d '{"orgSlug":"<org-id>","page":1,"perPage":20}'
```

## 请求约定与错误码 {/* #request-conventions */}

| 风格 | 路径前缀与方法 | `orgSlug` 位置 | JSON 与分页规则 |
|------|----------------|----------------|-----------------|
| **v1** | `/v1/query*` 或 `/api/v1/...`（`GET` / `POST`） | 路径 `{orgSlug}`（`/v1/query` 用请求头） | RFC 3339 时间戳；查询历史采用游标分页（`size`、`cursors`）；SQL Task 运行记录采用 `nextPageToken`。 |
| **v2** | `/api/v2/...`（固定 `POST`） | JSON 请求体必填 `"orgSlug"` | `lowerCamelCase` 字段；64 位整数以字符串返回；零值字段自动省略；未知字段返回 `400`；列表用 `page`（从 1 开始）与 `perPage`（≤ 100），运行历史用 `nextPageToken`。 |

| HTTP 状态码 | 含义与重试建议 |
|-------------|----------------|
| `200` | 请求成功（`"success": true`，结果通常位于 `data`）。 |
| `400` / `404` | 参数缺失或非法（`[CLIENT-5001]`），或资源不存在。请修正请求，勿直接重试。 |
| `401` / `403` | Token 无效/已禁用、客户端 IP 不在白名单、角色权限不足或接口未开放。 |
| `429` / `503` / `504` | 触发限流、下游暂不可用或超时，可按指数退避重试。 |
| `500` | 服务端错误或 v2 业务冲突（如 `[SERVER-6000] ... exists`），请先检查 `message` 再决定是否重试。 |

---

## 1. Query API（执行 SQL） {/* #query-api */}

| 方法 | 路径 | 权限 | 用途 |
|------|------|------|------|
| `POST` | `/v1/query` | Member (`Write`) | 提交 SQL（支持 `sql`、`session: {database, role, settings}`、`pagination: {wait_time_secs, max_rows_per_page}`、`params`、`query_id`） |
| `GET` | `/v1/query/{queryId}` | Member (`Read`) | 查询执行状态 |
| `GET` | `/v1/query/{queryId}/page/{pageNum}` | Member (`Read`) | 拉取指定结果分页 |
| `GET` | `/v1/query/{queryId}/final` | Member (`Read`) | 释放服务端结果集资源 |
| `POST` | `/v1/query/{queryId}/kill` | Member (`Write`) | 取消正在运行的查询 |

- **多集群路由保持**：每次响应都会返回 `X-DATABEND-ROUTE-HINT` 头；同一查询后续的 `status / page / final / kill` 请求必须原样回传最新值，否则在多集群计算集群上可能报 `Query ID not found`。
- **防转义技巧**：包含引号或分号的复杂 SQL 建议使用 `curl --data-binary @- <<'EOF'` 通过标准输入发送。
- **计算集群管理**：创建、扩缩容、启停计算集群请使用 `account_admin` 角色通过 `POST /v1/query` 执行 SQL。

```bash
curl -s -X POST 'https://api.databend.com/v1/query' \
  -H 'X-DATABENDCLOUD-TOKEN: <api-token>' \
  -H 'X-DATABENDCLOUD-ORG: <org-id>' \
  -H 'X-DATABENDCLOUD-WAREHOUSE: default' \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"sql":"SELECT version();"}
EOF
```

---

## 2. 控制台查询、元数据、Task Flow 与账单接口 {/* #console-endpoints */}

| 模块 | 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|------|
| **查询结果** | `GET` | `/api/v1/query/orgs/{orgSlug}/worksheet-query-results/{queryId}` | Member | 读取工作区缓存结果 |
| | `GET` | `/api/v1/orgs/{orgSlug}/query/{queryId}/download` | Export | 下载 CSV（`/download-excel` 导出 `.xlsx`） |
| **查询历史** | `POST` | `/api/v1/query/orgs/{orgSlug}/query-history/query` | Member | 检索历史（`/count` 统计条数；游标分页） |
| | `GET` | `/api/v1/query/orgs/{orgSlug}/query-history/{queryId}/detail` | Member | 查询详情（`/profile` 获取算子剖析树；`/sql-users` 列出 SQL 用户） |
| **计算集群** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/warehouses` | Member | 支持 `?warehouseName=&state=Running`（含 `/{name}`、`/{name}/processes`、`/warehouse-history/{name}`） |
| | `GET` | `/api/v1/orgs/{orgSlug}/warehouse-sizes` | Member | 查询可用计算集群规格 |
| **租户与指标** | `GET` | `/api/v1/orgs/{orgSlug}/tenant` | Member | 租户信息（`GET .../tenant/metrics/{queryType}` 获取时序监控） |
| **数据目录** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/databases` | Member | 遵循 SQL 角色可见性（含 `/{db}/tables[/{tbl}[/fields\|/config]]`、`/{db}/streams`、`/tenant/database-objects`） |
| **SQL Tasks** | `GET` | `/api/v1/orgs/{orgSlug}/tenant/tasks/{taskName}` | Member | 查看 SQL Task（`POST .../tenant/tasks-runs/query` 查运行记录） |
| **Task Flows (`v2`)** | `POST` | `/api/v2/taskflow` | Member | 只读查询编排流（含 `/names`、`/dag`、`/{id}/info`、`/versions[/{id}[/{ver}]]`、`/histories[/{id}]`） |
| **账号与组织** | `GET` | `/api/v1/account/info` | Self | 当前账号信息（`/api/v1/my/orgs`；`GET /api/v1/orgs/{orgSlug}[/members]`） |
| **账单用量** | `GET` | `/api/v1/billing/orgs/{orgSlug}/billing-histories` | Member | 账单列表（`/{id}`、`/{id}/details-v2`、`GET /api/v1/orgs/{orgSlug}/daily-usages`） |
| **支持工单** | `GET` / `POST` | `/api/v1/orgs/{orgSlug}/tickets` | Member / Creator | `GET /api/v1/tickets/category-options`；`POST .../tickets/query`；`GET`/`POST .../{ticketId}[/comments\|/{status}]` |

---

## 3. 数据集成 API（`v2`：数据源与同步任务） {/* #data-integration */}

所有 `v2` 接口均使用 `POST`，并在 JSON 请求体中传入 `{"orgSlug": "<org-id>", ...}`。

| 模块 | 路径 | 类型 / 权限 | 用途 |
|------|------|-------------|------|
| **数据源** | `/api/v2/data-integration/datasources` | Read · Member | 列出数据源（支持 `name`、`creator`、`sort`、`direction`、`page`、`perPage`） |
| | `/api/v2/data-integration/datasource/{datasourceId}/info` | Read · Member | 查看单个数据源详情（密钥脱敏为 `******`） |
| | `/api/v2/data-integration/datasource/test` | Probe · Member | 创建前测试连通性 |
| | `/api/v2/data-integration/datasource/create` | Write · Member | 创建数据源（`/{datasourceId}/update` 更新；`/datasource/delete` 删除） |
| | `/api/v2/data-integration/datasource/{datasourceId}/{mysql\|postgres}/tables` | Probe · Member | 探测源端表列表（`/{mysql\|tidb}/preview-objects` 预览 `tableRules` 匹配结果） |
| | `/api/v2/data-integration/{aws-sqs-s3\|tidb}/setup-info` | Read · Member | 获取 IAM Role ARN 与 External ID 配置信息 |
| **同步任务** | `/api/v2/data-integration/tasks` | Read · Member | 列出同步任务（支持按 `name`、`taskStatus`、`lastRunStatus`、`warehouse`、`creator`、`datasourceName` 过滤） |
| | `/api/v2/data-integration/task/{taskId}/info` | Read · Member | 获取任务配置与 `lastRunData` 同步进度 |
| | `/api/v2/data-integration/service/preview` | Probe · Member | 预览源数据（`/runtime-units` 查询运行规格） |
| | `/api/v2/data-integration/task/create` | Write · Member | 创建同步任务（`/{taskId}/update` 需 Creator 或 Admin） |
| | `/api/v2/data-integration/task/operate` | Write · Creator/Admin | 启停与删除：`1`=启动、`2`=停止、`3`=删除、`4`=恢复、`5`=取消 |
| | `/api/v2/data-integration/task/runs` | Read · Member | 运行记录（`/runs/{executeId}` 查详情；支持 `/mysql/snapshot/tables` 与 `/tidb/full-sync/tables`） |
| | `/api/v2/data-integration/task/{taskId}/metrics` | Read · Member | 同步指标（或 `GET /api/v1/orgs/{orgSlug}/tenant/metrics/{MySQLSync\|TiDBSync}`） |

<DetailsWrap>

<details>
<summary>Service ID、同步模式、表匹配规则与 MySQL CDC 编排流程</summary>

- **`serviceId` 与凭证字段**：`1` = `awsCredentials` (`accessKey`, `secretKey`) · `2` = `mysqlCredentials` (`host`, `port`, `username`, `password`, `database`, `sslMode`, `serverId`) · `3` = `postgresCredentials` (`host`, `port`, `username`, `password`, `database`, `schema`, `slotName`, `publication`) · `4` = `feiShuBot` (`url`, `warehouse`) · `5` = `awsSqsS3` (`roleARN`, `queueURL`, `bucket`, `prefix`, `suffix`) · `6` = `tidbCredentials` (`storageProvider`, `s3Bucket`, `s3Region`, `roleARN` 或密钥, `sqsQueueURL`) · `7` = `kafkaConsumer` (`brokers`, `authentication`, `saslPlain`, `tlsEncryption`) · `8` = `mnsOss`。
- **`syncMode`（MySQL / PostgreSQL / TiDB）**：`1` = 仅全量快照 (`continuousIngestion: 0`) · `2` = 仅增量 CDC (`1`) · `3` = 全量快照 + 增量 CDC (`1`)。
- **`operate` 操作码**：`1` = Start · `2` = Stop · `3` = Drop（须先停止任务） · `4` = Resume · `5` = Cancel。
- **`tableRules`（TiCDC 过滤语法）**：支持 `app.orders`、`shard_*.*`、`~^shard_\d+$.~^t`、`!*.tmp_*`（最多 50 条，从后往前匹配），创建前可通过 `/{mysql|tidb}/preview-objects` 预览。
- **Agent 创建 MySQL 同步标准步骤**：(1) `datasource/test` (`serviceId: 2`) → (2) 经用户确认后 `datasource/create` → (3) `mysql/tables` 或 `mysql/preview-objects` → (4) `GET .../tenant/warehouses` → (5) 确认后 `task/create` (`syncMode: 3`) → (6) 确认后 `task/operate` (`operate: 1`) → (7) 轮询 `task/{id}/info` (`lastRunData.mysqlLastRun`) 与 `metrics/MySQLSync` → (8) 失败时查 `task/runs/{executeId}` 的 `responseData.error` → (9) 用 `POST /v1/query` 核对目标表行数。

</details>

</DetailsWrap>

---

## 安全规范、限制与变更记录 {/* #security */}

- **最小权限与人工确认**：建议为 Agent 创建低权限专用账号并配置 Token IP 白名单；执行 `Write`、`Probe` 或创建工单前应先请用户确认。
- **保护模型上下文**：结构化密钥字段会脱敏为 `******`，但查询结果、SQL 文本、组织成员邮箱（`/members`）与工单正文可能进入大模型上下文；一旦 Token 泄露请立即在控制台禁用或删除。

<DetailsWrap>

<details>
<summary>API Token 不可调用的控制台接口</summary>

出于安全与计费隔离，以下控制台能力对账号 API Token 始终返回 HTTP `403`：
- **账号与凭证管理**：登录、修改密码/个人资料、OAuth 授权、创建或续期 API Token、重置 SQL 密码。
- **权限与资金操作**：邀请/移除成员、修改角色、支付方式、优惠券、消费限额、云市场订阅。
- **未开放的写操作**：审计日志搜索、工单附件上传下载、Cloud Agent 会话调用、Task Flow 增删改，以及控制台计算集群写接口（请改用 `/v1/query` 执行 SQL 管理）。

</details>

<details>
<summary>变更记录（Changelog）</summary>

### 2026-12-09 {/* #2026-12-09 */}
- **变更**：移除 `GET /api/v1/my/org-membership-requests`（列出待处理邀请），Agent、技能和脚本请勿依赖该接口；查看与处理邀请请在 Cloud 控制台操作。
- **变更**：Query API 移除仅面向 SQL 驱动长连接的会话接口（`/v1/session/login`、`/v1/session/heartbeat`、`/v1/session/logout`）；执行 SQL 请使用 `POST /v1/query` 及其 `status`、`page`、`final` 和 `kill` 请求。

### 2026-11-19 {/* #2026-11-19 */}
- **新增**：`POST /api/v2/data-integration/datasources` 新增可选过滤与排序字段 `name`、`creator`、`sort`、`direction`。
- **新增**：`POST /api/v2/data-integration/tasks` 新增可选过滤与排序字段 `name`、`taskStatus`、`lastRunStatus`、`warehouse`、`creator`、`datasourceName`、`sort`、`direction`。

### 2026-11-12 {/* #2026-11-12 */}
- **新增**：首个版本发布，向账号 API Token（`X-DATABENDCLOUD-TOKEN`）开放 14 个分类共 79 个接口。

</details>

</DetailsWrap>
