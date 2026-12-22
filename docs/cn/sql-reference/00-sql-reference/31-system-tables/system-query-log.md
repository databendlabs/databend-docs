---
title: system.query_log
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

这是一个只读的内存表，用于存储所有的查询日志。关于查询日志中可用字段的具体信息，请参阅[示例](#示例)部分。

## 扫描与 I/O 指标

从 v1.2.953 开始，存储 I/O 字段使用每查询计数器，包括已上报的远程节点 I/O。FUSE Parquet 扫描进度统计 prewhere 和运行时过滤器之前的工作量，不是通过过滤的行数。逻辑扫描字节数可以通过估算得到，不是存储传输字节数。结果较小不能证明扫描的数据较少。

有关字段定义、实时 `system.processes` 映射和计时范围，请参阅[查询历史指标范围](../32-system-history-tables/query-history.md#指标范围)。

## 凭证脱敏 {/* #credential-masking */}

查询历史会对可识别的凭证相关 SQL 语法中的值进行脱敏。例如用户密码、连接凭证、远程 UDF 请求头和 URL 凭证、webhook 选项，以及名称表明含有敏感信息的设置。合法的查询和 DML 表达式仍会显示。`WHERE token = 'abc'` 这样的谓词属于用户数据，而不是凭证选项，因此其中的字面量不会被自动隐藏。

对于无法解析的 SQL，历史记录中的脱敏会隐藏值，同时保留语句结构以供诊断。日志中的错误副本会使用该语句已记录的隐藏值进行清理。返回给提交查询的客户端的错误不会因此修改。

:::caution[日志中仍可能包含敏感数据]
脱敏不是通用的数据清理策略。规划前的请求日志使用另一条脱敏路径。其中的错误 SQL、未识别的凭证选项名称，以及部分存储过程参数或任务脚本，仍可能暴露凭证。经过变换的敏感值和较短的未加引号的值也可能无法从错误中清除。请限制对查询历史和服务端日志的访问。不要在普通查询字面量中放入敏感信息。
:::

## 设置会话标签

您可以为会话（Session）设置标签，以便在日志表中通过标签筛选日志。例如，使用以下命令为当前会话分配标签 `eric`：

```sql
set session query_tag='eric';
```

然后，运行查询（Query）并使用该标签在日志表中检索对应的日志记录：

```sql
show users;

select query_tag, query_text from system.query_log where query_tag='eric' limit 1;
```

结果将显示带有 `eric` 标签的查询记录：

```sql
-[ RECORD 1 ]-----------------------------------
               query_tag: eric
              query_text: SHOW USERS
```

## 示例

`system.query_log` 表存储了已执行查询的详细日志。以下是一个日志条目的示例：

```sql
SELECT * FROM system.query_log;
```

```sql
...
-[ RECORD 10 ]-----------------------------------
                log_type: 2
           log_type_name: Finish
            handler_type: HTTPQuery
               tenant_id: default
              cluster_id: default
                 node_id: bwElPLZxWt0F8LOFAqsIL2
                sql_user: root
          sql_user_quota: UserQuota<cpu:0,mem:0,store:0>
     sql_user_privileges: ROLES: ["account_admin"]
                query_id: 1957f343-564e-471f-b036-a10ff853357e
              query_kind: Other
              query_text: SHOW USERS
              query_hash: 63c65a28ae257d780e93a8a627190775
query_parameterized_hash: 63c65a28ae257d780e93a8a627190775
              event_date: 2025-04-27
              event_time: 2025-04-27 16:59:31.681036
        query_start_time: 2025-04-27 16:59:31.671825
       query_duration_ms: 9
query_queued_duration_ms: 0
        current_database: default
               databases:
                  tables:
                 columns:
             projections:
            written_rows: 0
           written_bytes: 0
       join_spilled_rows: 0
      join_spilled_bytes: 0
        agg_spilled_rows: 0
       agg_spilled_bytes: 0
   group_by_spilled_rows: 0
  group_by_spilled_bytes: 0
        written_io_bytes: 0
written_io_bytes_cost_ms: 0
               scan_rows: 1
              scan_bytes: 164
           scan_io_bytes: 0
   scan_io_bytes_cost_ms: 0
         scan_partitions: 0
        total_partitions: 0
             result_rows: 1
            result_bytes: 146
               cpu_usage: 8
            memory_usage: 0
  bytes_from_remote_disk: 0
   bytes_from_local_disk: 0
       bytes_from_memory: 0
             client_info:
          client_address: 192.168.65.1
              user_agent: bendsql/0.24.1-f1f7de0
          exception_code: 0
          exception_text:
             stack_trace:
          server_version: v1.2.731-nightly-eb671da5e5(rust-1.88.0-nightly-2025-04-27T06:06:12.942159732Z)
               query_tag: eric
        session_settings: query_tag=eric, scope: SESSION
                   extra:
             has_profile: true
       peek_memory_usage: {"bwElPLZxWt0F8LOFAqsIL2":576850}
