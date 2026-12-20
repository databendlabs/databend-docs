---
title: Data Management
---

Manage Fuse tables and object-storage lifecycle: fork zero-copy table clones, query or restore past snapshots, reclaim expired storage, store tables in your own S3 bucket, share live tables across tenants, and trace column lineage.

| Guide | Purpose |
|-------|---------|
| [**Zero-Copy Clone**](./01-zero-copy-clone.md) | Fork tables or historical snapshots in `<1s` without copying files (`CLONE`), test changes safely, and swap atomically (`SWAP WITH`) |
| [**Time Travel**](./02-time-travel.md) | Query past snapshots (`SELECT ... AT`), roll back data or schema changes (`FLASHBACK TO`), and restore dropped tables or databases (`UNDROP`) |
| [**Storage Vacuum**](./03-vacuum.md) | Reclaim object-storage space from expired snapshots, dropped objects, and temporary spill files (`VACUUM`) |
| [**External Tables**](./04-external-tables.md) | Store writable Fuse tables in your own S3 bucket and configure `S3_STORAGE_CLASS` (`standard` / `intelligent_tiering`) |
| [**Data Sharing**](./05-data-sharing.md) | Grant live, read-only cross-tenant table access via `SHARE` without copying files or exposing credentials |
| [**Data Lineage**](./06-data-lineage.md) | Trace upstream and downstream table, view, stage, and column dependencies with `GET_LINEAGE` |
