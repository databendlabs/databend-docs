---
title: system.tables
---

Provides metadata information for all tables. It includes details such as table properties, creation time, number of rows, data size, and more.

See also:

- [information_schema.tables](../20-information-schema-tables/information-schema-tables.md)
- [SHOW TABLES](../../10-sql-commands/00-ddl/01-table/show-tables.md)

```sql title='Examples:'
SELECT catalog, database, database_id, name, table_id, engine, num_rows, data_size, table_type
FROM system.tables
LIMIT 2;

┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ catalog │ database │ database_id │        name        │       table_id      │     engine     │ num_rows │ data_size │ table_type │
├─────────┼──────────┼─────────────┼────────────────────┼─────────────────────┼────────────────┼──────────┼───────────┼────────────┤
│ default │ system   │           0 │ metrics            │ 4611686018427387919 │ SystemMetrics  │     NULL │      NULL │ BASE TABLE │
│ default │ system   │           0 │ clustering_history │ 4611686018427387925 │ SystemLogTable │     NULL │      NULL │ BASE TABLE │
└──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

To show the schema of `system.tables`, use `DESCRIBE system.tables`:

```sql
DESCRIBE system.tables;

┌─────────────────────────────────────────────────────────────────────────────────────────┐
│         Field        │       Type      │  Null  │            Default           │  Extra │
├──────────────────────┼─────────────────┼────────┼──────────────────────────────┼────────┤
│ catalog              │ VARCHAR         │ NO     │ ''                           │        │
│ database             │ VARCHAR         │ NO     │ ''                           │        │
│ database_id          │ BIGINT UNSIGNED │ NO     │ 0                            │        │
│ name                 │ VARCHAR         │ NO     │ ''                           │        │
│ table_id             │ BIGINT UNSIGNED │ NO     │ 0                            │        │
│ total_columns        │ BIGINT UNSIGNED │ NO     │ 0                            │        │
│ engine               │ VARCHAR         │ NO     │ ''                           │        │
│ engine_full          │ VARCHAR         │ NO     │ ''                           │        │
│ cluster_by           │ VARCHAR         │ NO     │ ''                           │        │
│ is_transient         │ VARCHAR         │ NO     │ ''                           │        │
│ is_attach            │ VARCHAR         │ NO     │ ''                           │        │
│ created_on           │ TIMESTAMP       │ NO     │ '1970-01-01 00:00:00.000000' │        │
│ dropped_on           │ TIMESTAMP       │ YES    │ NULL                         │        │
│ updated_on           │ TIMESTAMP       │ NO     │ '1970-01-01 00:00:00.000000' │        │
│ num_rows             │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ data_size            │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ data_compressed_size │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ index_size           │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ bloom_index_size     │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ ngram_index_size     │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ inverted_index_size  │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ vector_index_size    │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ virtual_column_size  │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ number_of_segments   │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ number_of_blocks     │ BIGINT UNSIGNED │ YES    │ NULL                         │        │
│ owner                │ VARCHAR         │ YES    │ NULL                         │        │
│ comment              │ VARCHAR         │ NO     │ ''                           │        │
│ table_type           │ VARCHAR         │ NO     │ ''                           │        │
│ is_external          │ BOOLEAN         │ NO     │ false                        │        │
│ table_option         │ VARCHAR         │ NO     │ ''                           │        │
│ storage_param        │ VARCHAR         │ NO     │ ''                           │        │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```