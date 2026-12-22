---
title: system.settings
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.980"/>

`system.settings` 返回当前会话生效的系统设置，包括当前生效值、内置默认值、允许的取值范围及生效作用域级别。

```sql
SELECT * FROM system.settings;
```

也可以使用 [`SHOW SETTINGS`](../../10-sql-commands/50-administration-cmds/03-show-settings.md) 查看设置，通过 [`SET`](../../10-sql-commands/50-administration-cmds/02-set-global.md) 修改设置，或通过 [`UNSET`](../../10-sql-commands/50-administration-cmds/02-unset.md) 取消覆盖。

## 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | `String` | 设置名称。 |
| `value` | `String` | 当前会话实际生效的值。 |
| `default` | `String` | 内置默认值。 |
| `range` | `String` | 允许的数值范围或枚举取值（无额外限制时为 `None`）。 |
| `level` | `String` | 当前提供 `value` 的作用域级别：`SESSION`、`LOCAL`、`GLOBAL` 或 `DEFAULT`。详见[设置级别](../../10-sql-commands/50-administration-cmds/03-show-settings.md#setting-levels)。 |
| `description` | `String` | 设置用途说明。 |
| `type` | `String` | 值的数据类型（`UInt64`、`Float64` 或 `String`）。 |

## 常用会话与租户设置

下表列出了面向用户和运维的常用设置（已省略优化器内部开关、自动合并阈值与压测专用开关）。如需查看当前部署版本支持的全量设置，请直接执行 `SHOW SETTINGS` 或 `SELECT * FROM system.settings`。

| 名称 | 默认值 | 类型 | 说明 |
|------|--------|------|------|
| `acquire_lock_timeout` | `30` | `UInt64` | 获取表锁的最大等待秒数。 |
| `binary_input_format` | `utf-8` | `String` | 字符串字面量写入 `BINARY` 列时的解析格式（`HEX`、`BASE64`、`UTF-8` 或 `UTF-8-LOSSY`）。 |
| `binary_output_format` | `hex` | `String` | `BINARY` 列的展示格式（`HEX`、`BASE64`、`UTF-8` 或 `UTF-8-LOSSY`）。 |
| `data_retention_num_snapshots_to_keep` | `0` | `UInt64` | 执行 `VACUUM` 时保留的最新快照数；非零时优先于 `data_retention_time_in_days`。 |
| `data_retention_time_in_days` | `1` | `UInt64` | Time Travel 与 `VACUUM` 的历史数据保留天数。 |
| `date_format_style` | `Oracle` | `String` | 日期时间格式化函数使用的占位符风格（`Oracle` 或 `MySQL`）。 |
| `ddl_column_type_nullable` | `1` | `UInt64` | 建表或加列未显式声明 `NULL` / `NOT NULL` 时是否默认可空（`1` 可空，`0` 非空）。 |
| `default_order_by_null` | `nulls_last` | `String` | `ORDER BY` 默认的 `NULL` 排序位置（`nulls_first`、`nulls_last` 或 `nulls_first_on_asc_last_on_desc`）。 |
| `enable_auto_detect_datetime_format` | `0` | `UInt64` | 在函数、`COPY INTO` 及 `VARIANT` 类型转换中自动识别非 ISO 日期时间文本格式。 |
| `enable_query_result_cache` | `0` | `UInt64` | 启用查询结果缓存以加速重复执行的相同查询。 |
| `enable_stored_column_rewrite` | `1` | `UInt64` | 自动将匹配的查询表达式透明改写为读取 [`STORED` 计算列](../../10-sql-commands/00-ddl/07-stored-column/create-stored-column.md)。 |
| `enable_strict_datetime_parser` | `1` | `UInt64` | 启用严格的 ISO 8601 日期时间解析（`1`），或回退到宽松解析（`0`）。 |
| `geometry_output_format` | `GeoJSON` | `String` | `GEOMETRY` 空间数据的输出格式（`WKT`、`WKB`、`EWKT`、`EWKB` 或 `GeoJSON`）。 |
| `hide_options_in_show_create_table` | `1` | `UInt64` | 在 `SHOW CREATE TABLE` 输出中隐藏 `SNAPSHOT_LOCATION` 等底层存储选项。 |
| `http_handler_result_timeout_secs` | `240` | `UInt64` | HTTP 查询结果在无客户端轮询时保留的超时秒数。 |
| `idle_transaction_timeout_secs` | `14400` | `UInt64` | 显式事务在无后续语句时的空闲超时秒数。 |
| `load_file_metadata_expire_hours` | `24` | `UInt64` | `COPY INTO` 已加载文件去重元数据的保留小时数。 |
| `max_execute_time_in_seconds` | `0` | `UInt64` | 单条查询最大执行秒数（`0` 表示不限制）。 |
| `max_memory_usage` | `节点上限的 80%` | `UInt64` | 单节点可用于查询处理的最大内存字节数。 |
| `max_result_rows` | `0` | `UInt64` | 查询结果集返回的最大行数（`0` 表示不限制）。 |
| `max_storage_io_requests` | `auto` | `UInt64` | 单节点最大并发存储 I/O 请求数。 |
| `max_threads` | `num_cpus` | `UInt64` | 单节点执行查询的最大工作线程数。 |
| `network_policy` | `""` | `String` | 租户级默认网络策略名称。 |
| `numeric_cast_option` | `rounding` | `String` | 数值类型缩小小数位时的处理方式（`rounding` 四舍五入或 `truncating` 截断）。 |
| `parse_datetime_ignore_remainder` | `1` | `UInt64` | 解析日期时间字符串时忽略合法时间戳前缀后的尾部字符。 |
| `query_result_cache_max_bytes` | `1048576` | `UInt64` | 单条查询结果缓存的最大字节数。 |
| `query_result_cache_min_execute_secs` | `1` | `UInt64` | 查询至少执行达到该秒数后才写入结果缓存。 |
| `query_result_cache_ttl_secs` | `300` | `UInt64` | 查询结果缓存的存活时间（秒）。 |
| `query_tag` | `""` | `String` | 记录到 `system.query_log` 与 `system_history.query_history` 的会话标签。 |
| `quoted_ident_case_sensitive` | `1` | `UInt64` | 双引号包裹的标识符是否区分大小写（`1` 区分，`0` 不区分）。 |
| `sql_dialect` | `PostgreSQL` | `String` | SQL 方言兼容模式（`PostgreSQL`、`MySQL`、`Hive` 或 `Prql`）。 |
| `timezone` | `UTC` | `String` | 会话 IANA 时区名称（例如 `'UTC'` 或 `'Asia/Shanghai'`）。 |
| `unquoted_ident_case_sensitive` | `0` | `UInt64` | 未加引号的标识符是否区分大小写（`1` 区分，`0` 不区分）。 |
| `vector_refine_factor` | `2` | `UInt64` / `Float64` | 对 `refine = true` 的向量索引进行 FP16 精排时的候选倍数（`0` 禁用，或 `[1, 16]`，会话/查询级支持如 `1.5` 的小数）。 |
| `vector_search_ef` | `0` | `UInt64` | 向量索引 HNSW 搜索候选列表大小（`0` 自动使用候选数的 `2` 倍且至少 `800`）。 |
| `week_start` | `1` | `UInt64` | 周相关日期函数的每周起始日（`0` = 周日，`1` = 周一）。 |
