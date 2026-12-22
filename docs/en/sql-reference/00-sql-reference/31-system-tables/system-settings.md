---
title: system.settings
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`system.settings` returns the active settings of the current session, including their effective values, built-in defaults, valid ranges, and active scope levels.

```sql
SELECT * FROM system.settings;
```

You can also inspect settings with [`SHOW SETTINGS`](../../10-sql-commands/50-administration-cmds/03-show-settings.md), update them with [`SET`](../../10-sql-commands/50-administration-cmds/02-set-global.md), or reset overrides with [`UNSET`](../../10-sql-commands/50-administration-cmds/02-unset.md).

## Columns

| Column | Type | Description |
|--------|------|-------------|
| `name` | `String` | Setting name. |
| `value` | `String` | Effective value in the current session. |
| `default` | `String` | Built-in default value. |
| `range` | `String` | Accepted value range or enum values (`None` when unconstrained). |
| `level` | `String` | Active scope providing `value`: `SESSION`, `LOCAL`, `GLOBAL`, or `DEFAULT`. See [Setting Levels](../../10-sql-commands/50-administration-cmds/03-show-settings.md#setting-levels). |
| `description` | `String` | Summary of what the setting controls. |
| `type` | `String` | Value data type (`UInt64`, `Float64`, or `String`). |

## Common User-Facing Settings

The table below lists commonly tuned session and tenant settings. Internal optimizer, compaction, and testing switches are omitted; query `SHOW SETTINGS` or `SELECT * FROM system.settings` to inspect every setting available on your Databend deployment.

| Name | Default | Type | Description |
|------|---------|------|-------------|
| `acquire_lock_timeout` | `30` | `UInt64` | Maximum time in seconds to wait when acquiring a table lock. |
| `binary_input_format` | `utf-8` | `String` | How string literals are parsed into `BINARY` columns (`HEX`, `BASE64`, `UTF-8`, or `UTF-8-LOSSY`). |
| `binary_output_format` | `hex` | `String` | How `BINARY` values are rendered (`HEX`, `BASE64`, `UTF-8`, or `UTF-8-LOSSY`). |
| `data_retention_num_snapshots_to_keep` | `0` | `UInt64` | Number of recent snapshots retained during `VACUUM`. Nonzero values override `data_retention_time_in_days`. |
| `data_retention_time_in_days` | `1` | `UInt64` | Historical data retention window in days for Time Travel and `VACUUM`. |
| `date_format_style` | `Oracle` | `String` | Format token vocabulary used by date/time formatting functions (`Oracle` or `MySQL`). |
| `ddl_column_type_nullable` | `1` | `UInt64` | Whether columns without an explicit `NULL` / `NOT NULL` constraint default to nullable (`1`) or non-nullable (`0`). |
| `default_order_by_null` | `nulls_last` | `String` | Default `NULL` sort position (`nulls_first`, `nulls_last`, or `nulls_first_on_asc_last_on_desc`). |
| `enable_auto_detect_datetime_format` | `0` | `UInt64` | Auto-detects non-ISO date/time text formats across functions, `COPY INTO`, and `VARIANT` casts. |
| `enable_query_result_cache` | `0` | `UInt64` | Caches eligible query results to accelerate repeated identical queries. |
| `enable_stored_column_rewrite` | `1` | `UInt64` | Transparently rewrites matching query expressions to [`STORED` computed columns](../../10-sql-commands/00-ddl/07-stored-column/create-stored-column.md). |
| `enable_strict_datetime_parser` | `1` | `UInt64` | Requires strict ISO 8601 inputs in date/time parsers (`1`), or falls back to best-effort parsing (`0`). |
| `geometry_output_format` | `GeoJSON` | `String` | Output format for `GEOMETRY` values (`WKT`, `WKB`, `EWKT`, `EWKB`, or `GeoJSON`). |
| `hide_options_in_show_create_table` | `1` | `UInt64` | Hides internal storage metadata such as `SNAPSHOT_LOCATION` in `SHOW CREATE TABLE`. |
| `http_handler_result_timeout_secs` | `240` | `UInt64` | Seconds an HTTP query result stays cached without client polling before expiring. |
| `idle_transaction_timeout_secs` | `14400` | `UInt64` | Idle timeout in seconds for an open transaction without new statements. |
| `load_file_metadata_expire_hours` | `24` | `UInt64` | Hours to retain `COPY INTO` file-load deduplication metadata. |
| `max_execute_time_in_seconds` | `0` | `UInt64` | Maximum query execution time in seconds (`0` means unlimited). |
| `max_memory_usage` | `80% of node limit` | `UInt64` | Maximum memory in bytes available for query processing on a node. |
| `max_result_rows` | `0` | `UInt64` | Maximum number of rows returned in a query result (`0` means unlimited). |
| `max_storage_io_requests` | `auto` | `UInt64` | Maximum concurrent storage I/O requests per node. |
| `max_threads` | `num_cpus` | `UInt64` | Maximum worker threads used to execute a query on each node. |
| `network_policy` | `""` | `String` | Tenant-wide network policy name. |
| `numeric_cast_option` | `rounding` | `String` | Numeric cast behavior when reducing scale (`rounding` or `truncating`). |
| `parse_datetime_ignore_remainder` | `1` | `UInt64` | Ignores trailing characters after a valid timestamp prefix during string parsing. |
| `query_result_cache_max_bytes` | `1048576` | `UInt64` | Maximum size in bytes of a single cached query result. |
| `query_result_cache_min_execute_secs` | `1` | `UInt64` | Minimum execution duration in seconds before a query result is cached. |
| `query_result_cache_ttl_secs` | `300` | `UInt64` | Time-to-live in seconds for cached query results. |
| `query_tag` | `""` | `String` | Custom session label recorded in `system.query_log` and `system_history.query_history`. |
| `quoted_ident_case_sensitive` | `1` | `UInt64` | Treats double-quoted identifiers as case-sensitive (`1`) or case-insensitive (`0`). |
| `sql_dialect` | `PostgreSQL` | `String` | SQL dialect conventions (`PostgreSQL`, `MySQL`, `Hive`, or `Prql`). |
| `timezone` | `UTC` | `String` | IANA session timezone (for example, `'UTC'` or `'America/Los_Angeles'`). |
| `unquoted_ident_case_sensitive` | `0` | `UInt64` | Treats unquoted identifiers as case-sensitive (`1`) or case-insensitive (`0`). |
| `vector_refine_factor` | `2` | `UInt64` / `Float64` | Candidate multiplier (`0` or `[1, 16]`, including fractional session/query values such as `1.5`) for FP16 rescoring on vector indexes created with `refine = true`. |
| `vector_search_ef` | `0` | `UInt64` | HNSW search candidate list size (`0` uses `2x` the candidate budget, at least `800`). |
| `week_start` | `1` | `UInt64` | First day of the week for week functions (`0` = Sunday, `1` = Monday). |
