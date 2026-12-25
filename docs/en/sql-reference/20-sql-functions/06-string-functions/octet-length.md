---
title: OCTET_LENGTH
---

Returns the length of a string in UTF-8 bytes. Unlike [LENGTH](length.md), which counts Unicode characters, `OCTET_LENGTH()` counts encoded bytes.

## Syntax

```sql
OCTET_LENGTH(<str>)
```

## Examples

```sql
SELECT OCTET_LENGTH('databend'), OCTET_LENGTH('你好'), LENGTH('你好');
```

```
┌──────────────────────────┬────────────────────┬──────────────┐
│ octet_length('databend') │ octet_length('你好') │ length('你好') │
├──────────────────────────┼────────────────────┼──────────────┤
│                        8 │                  6 │            2 │
└──────────────────────────┴────────────────────┴──────────────┘
```
