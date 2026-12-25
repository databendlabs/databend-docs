---
title: 系统历史表
---

import EEFeature from '@site/src/components/EEFeature';
import DetailsWrap from '@site/src/components/DetailsWrap';

<EEFeature featureName='SYSTEM HISTORY'/>

# 系统历史表

Databend 的系统历史表通过自动跟踪数据库活动，提供**数据治理（Data Governance）**能力，以满足合规性、安全监控和性能分析的需求。

## 可用表

| 表 | 用途 | 主要用例 |
| ------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| [query_history](query-history.md) | 完整的 SQL 执行审计跟踪 | 性能分析、合规性跟踪、使用情况监控 |
| [access_history](access-history.md) | 数据访问和修改日志 | 数据血缘、合规性报告、变更管理 |
| [login_history](login-history.md) | 用户身份验证跟踪 | 安全审计、失败登录监控、访问模式分析 |
| [profile_history](profile-history.md) | 详细的查询执行配置文件 | 性能优化、资源规划、瓶颈识别 |
| [log_history](log-history.md) | 原始系统日志和事件 | 系统故障排查、错误分析、运营监控 |
| `lineage_history` | 对象级与列级数据血缘（通过 `[lineage]` 启用） | 变更影响分析、数据溯源、[数据血缘](/guides/data-management/data-lineage) |

## 权限

**访问限制：**

- 只允许 `SELECT` 和 `DROP` 操作
- 禁止所有用户执行 `ALTER` 操作
- 所有权不可转移

**所需权限：**
要查询系统历史表，用户需要以下权限之一：

- `GRANT SELECT ON *.*`（全局访问）
- `GRANT SELECT ON system_history.*`（数据库访问）
- `GRANT SELECT ON system_history.table_name`（表级访问）

**示例：**

```sql
-- 为合规团队创建审计角色
CREATE ROLE audit_team;
GRANT SELECT ON system_history.* TO ROLE audit_team;
CREATE USER compliance_officer IDENTIFIED BY 'secure_password' WITH DEFAULT_ROLE='audit_team';
GRANT ROLE audit_team TO USER compliance_officer;
```

## 配置

### Databend Cloud

✅ **自动启用** - 所有系统历史表已就绪，无需任何配置。

### 私有化部署 Databend

<DetailsWrap>
<details open>
<summary>📝 **需手动配置** - 点击展开配置详情</summary>

#### 最小配置

在 `databend-query.toml` 中启用 `[log.history]`，并按需配置需要采集的历史表。启用 `[log.history]` 后，`log_history` 会自动包含，无需显式列出（仅在需要自定义保留时长时配置）；其他历史表均可按需选择性启用。

```toml
[log.history]
on = true

# 按需启用所需的历史表（log_history 会自动包含）
# retention 为可选项（默认：168 小时 = 7 天）
[[log.history.tables]]
table_name = "query_history"
retention = 168  # 可选：7 天（默认）

[[log.history.tables]]
table_name = "login_history"
retention = 168

[[log.history.tables]]
table_name = "access_history"
retention = 168

[[log.history.tables]]
table_name = "profile_history"
retention = 168

# 可选：仅在需要自定义 log_history 保留时长时配置
[[log.history.tables]]
table_name = "log_history"
retention = 168
```

如需启用 `system_history.lineage_history`，请在 `databend-query.toml` 中单独配置 `[lineage]`（详见[数据血缘](/guides/data-management/data-lineage#enable-data-lineage)）：

```toml
[lineage]
on = true
# retention = 720  # 可选：血缘保留时长（单位小时，默认永久保留）
```

#### 自定义存储（可选）

默认情况下，历史表使用主数据库存储。如需使用独立的 S3 存储：

```toml
[log.history]
on = true
storage_on = true

[log.history.storage]
type = "s3"

[log.history.storage.s3]
bucket = "your-history-bucket"
root = "history_tables"
endpoint_url = "https://s3.amazonaws.com"
access_key_id = "your-access-key"
secret_access_key = "your-secret-key"


[[log.history.tables]]
table_name = "query_history"

[[log.history.tables]]
table_name = "profile_history"

[[log.history.tables]]
table_name = "login_history"

[[log.history.tables]]
table_name = "access_history"
```

> ⚠️ **注意：** 更改存储配置时，现有历史表将被删除并重新创建。

</details>
</DetailsWrap>

有关完整配置选项，请参阅 [查询配置：[log.history] 部分](/guides/self-hosted/references/node-config/query-config#loghistory-section)。