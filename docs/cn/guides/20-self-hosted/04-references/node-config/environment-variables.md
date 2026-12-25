---
title: 环境变量
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.956"/>

你可以通过环境变量指定自定义配置文件路径，或按需覆盖 Query 节点的单项配置，便于容器化部署与敏感凭据管理。

:::note
并非所有配置项都支持通过环境变量覆盖；未提供环境变量的参数，请直接在配置文件中修改。
:::

## 设置配置文件路径

`METASRV_CONFIG_FILE` 与 `CONFIG_FILE` 分别用于指定 [databend-meta.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-meta.toml) 和 [databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 的路径：

```bash title='示例'
export METASRV_CONFIG_FILE='/etc/databend/databend-meta.toml'
export CONFIG_FILE='/etc/databend/databend-query.toml'
```

## Meta 环境变量

`databend-meta` 仅支持通过 `METASRV_CONFIG_FILE` 指定配置文件路径，不再支持通过单个环境变量（如 `METASRV_*`、`KVSRV_*` 或 `ADMIN_API_ADDRESS`）覆盖参数。

请在 [databend-meta.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-meta.toml) 中管理所有 Meta 节点参数，详见 [Meta 配置](metasrv-config.md)。

## Query 环境变量

[databend-query.toml](https://github.com/databendlabs/databend/blob/main/scripts/distribution/configs/databend-query.toml) 中 `[query]` 与 `[storage]` 段落的参数均可通过环境变量配置。变量名以 `QUERY` 或 `STORAGE` 开头，后接下划线分隔的参数名。

Databend 同样兼容常见对象存储的标准环境变量名，方便沿用你熟悉的命名方式。例如，设置 S3 的 Access Key ID 时，既可以使用 Databend 的 `STORAGE_S3_ACCESS_KEY_ID`，也可以直接使用 AWS S3 通用的 `AWS_ACCESS_KEY_ID`。

<a id="alibaba-cloud-oss-credential-aliases"></a>

### Alibaba Cloud OSS 凭据别名

从 v1.2.956 开始，Query 服务将以下 Alibaba Cloud 别名加载到 OSS 配置：

| Alibaba Cloud 变量 | Databend 变量 | 配置字段 |
|------------------------|-------------------|---------------------|
| `ALIBABA_CLOUD_ROLE_ARN` | `STORAGE_OSS_ROLE_ARN` | `storage.oss.role_arn` |
| `ALIBABA_CLOUD_ACCESS_KEY_ID` | `STORAGE_OSS_ACCESS_KEY_ID` | `storage.oss.access_key_id` |
| `ALIBABA_CLOUD_ACCESS_KEY_SECRET` | `STORAGE_OSS_ACCESS_KEY_SECRET` | `storage.oss.access_key_secret` |

仅当 `STORAGE_OSS_ROLE_ARN` 未设置或为空时，角色别名才生效。Access Key 别名必须成对使用：两个 Databend Access Key 变量都未设置或为空，且两个 Alibaba Cloud Access Key 变量都非空。缺少一项的别名对会被忽略。加载器不会将一个 Databend Access Key 变量与一个 Alibaba Cloud 别名组合。

配置优先级从低到高为：配置文件、环境变量、命令行参数。在环境变量层，非空 Databend 变量优先于这些别名。被接受的别名可以覆盖配置文件中的值。其他配置字段保持不变。

对于 RRSA 部署，Pod 可以提供角色和 OIDC 输入，而不配置静态 Access Key：

```bash
export ALIBABA_CLOUD_ROLE_ARN='<role-arn>'
export ALIBABA_CLOUD_OIDC_PROVIDER_ARN='<oidc-provider-arn>'
export ALIBABA_CLOUD_OIDC_TOKEN_FILE='/var/run/secrets/ack.alibabacloud.com/rrsa-tokens/token'
```

请使用部署实际挂载的令牌文件路径。Query 服务必须能够读取该文件。如果访问失败，请检查身份联合、角色权限、Bucket Policy 和 STS 可用性。

不要将 Access Key 和投射令牌写入共享日志。请使用部署的 Secret 注入，不要将真实凭据保存到 Shell 历史记录。
