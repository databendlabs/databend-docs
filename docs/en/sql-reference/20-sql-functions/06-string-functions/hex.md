---
title: HEX
---

Returns the hexadecimal string representation of a string, binary, or integer value.

For integers, `HEX()` returns uppercase hexadecimal digits (for example, `HEX(255)` returns `'FF'`), whereas [TO_HEX](../02-conversion-functions/to-hex.md) returns lowercase hexadecimal digits (for example, `TO_HEX(255)` returns `'ff'`).

## Syntax

```sql
HEX(<expr>)
```

## Examples

```sql
SELECT HEX('ABC'), HEX(255), TO_HEX(255);
```

```
┌────────────┬──────────┬─────────────┐
│ hex('ABC') │ hex(255) │ to_hex(255) │
├────────────┼──────────┼─────────────┤
│ 414243     │ FF       │ ff          │
└────────────┴──────────┴─────────────┘
```
