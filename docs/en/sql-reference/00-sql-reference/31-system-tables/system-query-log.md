---
title: system.query_log
---

import FunctionDescription from '@site/src/components/FunctionDescription';

<FunctionDescription description="Introduced or updated: v1.2.957"/>

A read-only in-memory table stores all the query logs. For the specific fields available in the query logs, refer to the [Examples](#examples) section.

## Scan and I/O Metrics

Since v1.2.953, storage I/O fields use per-query counters, including reported remote-node I/O. FUSE Parquet scan progress counts workload before prewhere and runtime filters, not the rows that survive them. Logical scan bytes can be estimated and are not storage-transfer bytes. A small result does not prove that little data was scanned.

For the field definitions, live `system.processes` mapping, and timing scope, see [Query History Metric Scopes](../32-system-history-tables/query-history.md#metric-scopes).

## Credential Masking

Query history masks values in recognized credential-bearing SQL syntax. Examples include user passwords, connection credentials, remote UDF headers and URL credentials, webhook options, and secret-named settings. Valid query and DML expressions remain visible. A predicate such as `WHERE token = 'abc'` is user data, not a credential option, so its literal is not automatically hidden.

For SQL that cannot be parsed, history masking hides values while preserving statement structure for diagnosis. Logged error copies are scrubbed using the hidden values recorded for the statement. Errors returned to the submitting client are not changed by this scrubbing.

:::caution[Logs can still contain sensitive data]
Masking is not a general data-redaction policy. Pre-planning request logs use a different masking path. Malformed SQL, unrecognized credential option names, and some procedure arguments or task scripts can still expose credentials there. Transformed secret values and short unquoted values can also escape error scrubbing. Restrict access to query history and server logs. Do not put secrets in ordinary query literals.
:::

## Setting a Session Tag

You can optionally assign a tag to your session, making it easier to filter logs in the log table based on the assigned session tag. For example, the following assigns the tag `eric` to the current session:

```sql
set session query_tag='eric';
```

We can then run a query and retrieve the log from the log table using the assigned tag:

```sql
show users;

select query_tag, query_text from system.query_log where query_tag='eric' limit 1;
```

In the returned result, you can find the record for the query, tagged as 'eric':

```sql
-[ RECORD 1 ]-----------------------------------
               query_tag: eric
              query_text: SHOW USERS
```

## Examples

The `system.query_log` table stores detailed logs of executed queries. Here's an example of what the log entry looks like:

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
```
