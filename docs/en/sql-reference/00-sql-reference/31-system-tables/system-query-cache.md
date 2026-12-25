---
title: system.query_cache
---

Stores information about cached query results, including the query ID, result size, and cached file location.

| Column               | Type    | Description                                                                |
|----------------------|---------|----------------------------------------------------------------------------|
| `query_id`           | String  | The unique identifier of the query whose result is cached.                 |
| `result_size`        | UInt64  | The size (in bytes) of the cached result file.                             |
| `num_rows`           | UInt64  | The number of rows in the cached result.                                   |
| `partitions_sha`     | String  | The hash of the source partitions used to validate cache consistency.      |
| `location`           | String  | The storage location (for example, internal path) of the cached result file. |
| `cache_key_extras`   | String  | Extra context included in the cache key (for example, session settings).   |
| `active_result_scan` | Boolean | Whether a `RESULT_SCAN` query is currently using the cached result.        |

Example:

```sql
SELECT * FROM system.query_cache;

┌────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│               query_id               │ result_size │ num_rows │                          partitions_sha                          │                                                         location                                                        │ cache_key_extras │ active_result_scan │
├──────────────────────────────────────┼─────────────┼──────────┼──────────────────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┼──────────────────┼────────────────────┤
│ 39497827-9f20-464d-8389-0fb08129d9d4 │          13 │        3 │ 0756b2601aec1bccd8cc4b31f15692a993609364eead4595555933f2ec5f4f0d │ _result_cache/60050f5b0dc42f13b9803380b8dd576e582c66fcac68db0cdd1af915db166843/7468ce283bf9487fbc039b76c93047c1.parquet │                  │ false              │
└────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```