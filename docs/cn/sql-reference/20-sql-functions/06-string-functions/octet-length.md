---
title: OCTET_LENGTH
---

返回字符串的 UTF-8 字节长度。与统计 Unicode 字符数的 [LENGTH](length.md) 不同，`OCTET_LENGTH()` 返回编码后的字节数。

## 语法

```sql
OCTET_LENGTH(<str>)
```

## 示例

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
