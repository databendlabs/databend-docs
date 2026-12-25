---
title: UNSET
---
import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

Removes session-level or global-level overrides for one or more system settings, falling back to the next active [Setting Level](03-show-settings.md#setting-levels) (`SESSION` -> `LOCAL` -> `GLOBAL` -> `DEFAULT`).

See also: [`SET`](02-set-global.md), [`SHOW SETTINGS`](03-show-settings.md)

## Syntax

```sql
-- Unset one setting (defaults to SESSION)
UNSET [ SESSION | GLOBAL ] <setting_name>

-- Unset multiple settings
UNSET [ SESSION | GLOBAL ] ( <setting_name>, <setting_name> [, ...] )
```

| Scope | Description |
|-------|-------------|
| `SESSION` (default) | Removes only the session-level override in the current session, restoring any node-level (`LOCAL`), tenant-level (`GLOBAL`), or built-in (`DEFAULT`) value. |
| `GLOBAL` | Removes only the tenant-level override from Meta service; any active `SESSION` or `LOCAL` override remains in effect. |

:::note
Since v1.2.605, `UNSET <setting_name>` defaults to `UNSET SESSION <setting_name>`. Use `UNSET GLOBAL <setting_name>` to remove a tenant-wide setting configured with `SET GLOBAL`. Global-only settings require `UNSET GLOBAL`.
:::

## Examples

### Remove a Global Override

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

### Fall Back from Session to Global

`UNSET` (or `UNSET SESSION`) removes only the session override and preserves any `GLOBAL` setting:

```sql
SET GLOBAL timezone = 'Asia/Shanghai';
SET timezone = 'America/Santiago';
SHOW SETTINGS LIKE 'timezone';

┌──────────┬──────────────────┬─────────┬───────────────────────────────────────────────────┬─────────┬────────────────────┬────────┐
│   name   │      value       │ default │                       range                       │  level  │    description     │  type  │
├──────────┼──────────────────┼─────────┼───────────────────────────────────────────────────┼─────────┼────────────────────┼────────┤
│ timezone │ America/Santiago │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ SESSION │ Sets the timezone. │ String │
└──────────┴──────────────────┴─────────┴───────────────────────────────────────────────────┴─────────┴────────────────────┴────────┘

-- Removes the SESSION override; GLOBAL ('Asia/Shanghai') becomes active again
UNSET timezone;
SHOW SETTINGS LIKE 'timezone';

┌──────────┬───────────────┬─────────┬───────────────────────────────────────────────────┬────────┬────────────────────┬────────┐
│   name   │     value     │ default │                       range                       │ level  │    description     │  type  │
├──────────┼───────────────┼─────────┼───────────────────────────────────────────────────┼────────┼────────────────────┼────────┤
│ timezone │ Asia/Shanghai │ UTC     │ ["Africa/Abidjan", "Africa/Accra", "Africa/Add... │ GLOBAL │ Sets the timezone. │ String │
└──────────┴───────────────┴─────────┴───────────────────────────────────────────────────┴────────┴────────────────────┴────────┘
```

### Unset Multiple Settings at Once

```sql
SET timezone = 'America/Los_Angeles';
SET max_threads = 4;

UNSET (timezone, max_threads);
```
