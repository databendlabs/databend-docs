---
title: H3_EXACT_EDGE_LENGTH_RADS
---

Computes the length of this directed edge, in radians.

## Syntax

```sql
H3_EXACT_EDGE_LENGTH_RADS(h3)
```

## Examples

```sql
SELECT H3_EXACT_EDGE_LENGTH_RADS(1319695429381652479);

┌────────────────────────────────────────────────┐
│ h3_exact_edge_length_rads(1319695429381652479) │
├────────────────────────────────────────────────┤
│                           0.001297649871707212 │
└────────────────────────────────────────────────┘
```
