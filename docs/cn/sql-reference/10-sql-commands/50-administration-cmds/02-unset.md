---
title: UNSET
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

移除一个或多个系统设置在会话级或全局级的覆盖值，并按[设置级别优先级](03-show-settings.md#setting-levels)自动回退到下一级生效值（`SESSION` -> `LOCAL` -> `GLOBAL` -> `DEFAULT`）。

另请参阅：[`SET`](02-set-global.md)、[`SHOW SETTINGS`](03-show-settings.md)

## 语法

```sql
-- 取消单个设置（默认为 SESSION 级别）
UNSET [ SESSION | GLOBAL ] <setting_name>

-- 同时取消多个设置
UNSET [ SESSION | GLOBAL ] ( <setting_name>, <setting_name> [, ...] )
```

| 作用域 | 说明 |
|--------|------|
| `SESSION`（默认） | 仅移除当前会话中的会话级覆盖值，回退到节点配置（`LOCAL`）、租户全局（`GLOBAL`）或内置默认值（`DEFAULT`）。 |
| `GLOBAL` | 仅移除 Meta 服务中的租户全局覆盖值；当前已生效的 `SESSION` 或 `LOCAL` 覆盖值保持不变。 |

:::note
自 v1.2.605 起，`UNSET <setting_name>` 默认等价于 `UNSET SESSION <setting_name>`。如需移除通过 `SET GLOBAL` 设置的租户全局配置，请显式执行 `UNSET GLOBAL <setting_name>`。仅支持全局作用域的设置必须使用 `UNSET GLOBAL`。
:::

## 示例

### 移除全局覆盖并恢复默认值

```sql
SET GLOBAL timezone = 'Asia/Shanghai';
SHOW SETTINGS LIKE 'timezone';

┌──────────┬───────────────┬─────────┬───────────────────────────────────────────────────┬────────┬────────────────────┬────────┐
│   name   │     value     │ default │                       range                       │ level  │    description     │  type  │
├──────────┼───────────────┼─────────┼───────────────────────────────────────────────────┼────────┼────────────────────┼────────┤
│ timezone │ Asia/Shanghai │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ GLOBAL │ Sets the timezone. │ String │
└──────────┴───────────────┴─────────┴───────────────────────────────────────────────────┴────────┴────────────────────┴────────┘

UNSET GLOBAL timezone;
SHOW SETTINGS LIKE 'timezone';

┌──────────┬───────┬─────────┬───────────────────────────────────────────────────┬─────────┬────────────────────┬────────┐
│   name   │ value │ default │                       range                       │  level  │    description     │  type  │
├──────────┼───────┼─────────┼───────────────────────────────────────────────────┼─────────┼────────────────────┼────────┤
│ timezone │ UTC   │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ DEFAULT │ Sets the timezone. │ String │
└──────────┴───────┴─────────┴───────────────────────────────────────────────────┴─────────┴────────────────────┴────────┘
```

### 移除会话覆盖并回退到全局设置

`UNSET`（即 `UNSET SESSION`）只移除当前会话覆盖，保留已配置的 `GLOBAL` 值：

```sql
SET GLOBAL timezone = 'Asia/Shanghai';
SET timezone = 'America/Santiago';
SHOW SETTINGS LIKE 'timezone';

┌──────────┬──────────────────┬─────────┬───────────────────────────────────────────────────┬─────────┬────────────────────┬────────┐
│   name   │      value       │ default │                       range                       │  level  │    description     │  type  │
├──────────┼──────────────────┼─────────┼───────────────────────────────────────────────────┼─────────┼────────────────────┼────────┤
│ timezone │ America/Santiago │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ SESSION │ Sets the timezone. │ String │
└──────────┴──────────────────┴─────────┴───────────────────────────────────────────────────┴─────────┴────────────────────┴────────┘

-- 仅移除 SESSION 级覆盖，重新回退到 GLOBAL 级（'Asia/Shanghai'）
UNSET timezone;
SHOW SETTINGS LIKE 'timezone';

┌──────────┬───────────────┬─────────┬───────────────────────────────────────────────────┬────────┬────────────────────┬────────┐
│   name   │     value     │ default │                       range                       │ level  │    description     │  type  │
├──────────┼───────────────┼─────────┼───────────────────────────────────────────────────┼────────┼────────────────────┼────────┤
│ timezone │ Asia/Shanghai │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ GLOBAL │ Sets the timezone. │ String │
└──────────┴───────────────┴─────────┴───────────────────────────────────────────────────┴────────┴────────────────────┴────────┘
```

### 批量重置多个会话设置

```sql
SET timezone = 'America/Los_Angeles';
SET max_threads = 4;

UNSET (timezone, max_threads);
```
