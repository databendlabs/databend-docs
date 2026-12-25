---
title: INTERSECT_COUNT
---

Aggregate function that counts the number of elements present in the intersection of bitmaps matching all specified tag values within each group.

## Syntax

```sql
INTERSECT_COUNT('<tag1>', '<tag2>', ...)(<bitmap_column>, <tag_column>)
```

## Examples

```sql
CREATE TABLE user_events (
    event_date DATE,
    tag STRING,
    user_bitmap BITMAP
);

INSERT INTO user_events VALUES
    ('2025-01-01', 'view', TO_BITMAP('1, 2, 3, 4')),
    ('2025-01-01', 'click', TO_BITMAP('2, 3, 5')),
    ('2025-01-01', 'purchase', TO_BITMAP('3, 5')),
    ('2025-01-02', 'view', TO_BITMAP('1, 2, 6')),
    ('2025-01-02', 'click', TO_BITMAP('6, 7'));

SELECT
    event_date,
    INTERSECT_COUNT('view', 'click')(user_bitmap, tag) AS view_and_click,
    INTERSECT_COUNT('view', 'click', 'purchase')(user_bitmap, tag) AS all_three
FROM user_events
GROUP BY event_date
ORDER BY event_date;

┌────────────┬────────────────┬───────────┐
│ event_date │ view_and_click │ all_three │
├────────────┼────────────────┼───────────┤
│ 2025-01-01 │              2 │         1 │
│ 2025-01-02 │              1 │         0 │
└────────────┴────────────────┴───────────┘
```