---
title: 位图（Bitmap）函数
---

本页面全面介绍 Databend 中的位图函数，按功能分类以便查阅。

## 位图操作

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [BITMAP_AND](bitmap-and.md) | 对两个位图执行按位与 | `BITMAP_AND(BUILD_BITMAP([1,4,5]), BUILD_BITMAP([4,5]))` → `{4,5}` |
| [BITMAP_OR](bitmap-or.md) | 对两个位图执行按位或 | `BITMAP_OR(BUILD_BITMAP([1,2]), BUILD_BITMAP([2,3]))` → `{1,2,3}` |
| [BITMAP_XOR](bitmap-xor.md) | 对两个位图执行按位异或 | `BITMAP_XOR(BUILD_BITMAP([1,2,3]), BUILD_BITMAP([2,3,4]))` → `{1,4}` |
| [BITMAP_NOT](bitmap-not.md) | 返回第一个位图中不在第二个位图里的元素（BITMAP_AND_NOT 的别名） | `BITMAP_NOT(BUILD_BITMAP([1,4,5]), BUILD_BITMAP([5,6,7]))` → `{1,4}` |
| [BITMAP_AND_NOT](bitmap-and-not.md) | 返回第一个位图存在但第二个位图不存在的元素 | `BITMAP_AND_NOT(BUILD_BITMAP([1,2,3]), BUILD_BITMAP([2,3]))` → `{1}` |
| [BITMAP_UNION](bitmap-union.md) | 对位图列执行按位或聚合 | `BITMAP_UNION(bitmap_col)` → `{1,2,3}` |
| [BITMAP_INTERSECT](bitmap-intersect.md) | 对位图列执行按位与聚合 | `BITMAP_INTERSECT(bitmap_col)` → `{2,3}` |

## 位图信息

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [BITMAP_COUNT](bitmap-count.md) | 返回位图元素数量 | `BITMAP_COUNT(BUILD_BITMAP([1,2,3]))` → `3` |
| [BITMAP_CONTAINS](bitmap-contains.md) | 检查位图是否包含特定元素 | `BITMAP_CONTAINS(BUILD_BITMAP([1,2,3]), 2)` → `true` |
| [BITMAP_HAS_ANY](bitmap-has-any.md) | 检查位图是否包含另一位图的任意元素 | `BITMAP_HAS_ANY(BUILD_BITMAP([1,2,3]), BUILD_BITMAP([3,4]))` → `true` |
| [BITMAP_HAS_ALL](bitmap-has-all.md) | 检查位图是否包含另一位图的所有元素 | `BITMAP_HAS_ALL(BUILD_BITMAP([1,2,3]), BUILD_BITMAP([2,3]))` → `true` |
| [BITMAP_MIN](bitmap-min.md) | 返回位图最小元素 | `BITMAP_MIN(BUILD_BITMAP([1,2,3]))` → `1` |
| [BITMAP_MAX](bitmap-max.md) | 返回位图最大元素 | `BITMAP_MAX(BUILD_BITMAP([1,2,3]))` → `3` |
| [BITMAP_CARDINALITY](bitmap-cardinality.md) | 返回位图元素数量 | `BITMAP_CARDINALITY(BUILD_BITMAP([1,2,3]))` → `3` |

## 位图计数操作

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [BITMAP_AND_COUNT](bitmap-and-count.md) | 对位图列执行按位与聚合并返回元素数量 | `BITMAP_AND_COUNT(bitmap_col)` → `2` |
| [BITMAP_OR_COUNT](bitmap-or-count.md) | 对位图列执行按位或聚合并返回元素数量 | `BITMAP_OR_COUNT(bitmap_col)` → `3` |
| [BITMAP_XOR_COUNT](bitmap-xor-count.md) | 对位图列执行按位异或聚合并返回元素数量 | `BITMAP_XOR_COUNT(bitmap_col)` → `2` |
| [BITMAP_NOT_COUNT](bitmap-not-count.md) | 对位图列执行按位差集聚合并返回元素数量 | `BITMAP_NOT_COUNT(bitmap_col)` → `1` |
| [INTERSECT_COUNT](intersect-count.md) | 统计匹配所有指定标签的位图交集中的元素数量 | `INTERSECT_COUNT('tag1', 'tag2')(bitmap_col, tag_col)` → `2` |

## 位图子集操作

| 函数 | 描述 | 示例 |
|----------|-------------|---------|
| [SUB_BITMAP](sub-bitmap.md) | 提取位图子集 | `SUB_BITMAP(BUILD_BITMAP([1,2,3,4,5]), 1, 3)` → `{2,3,4}` |
| [BITMAP_SUBSET_IN_RANGE](bitmap-subset-in-range.md) | 返回指定范围内的位图子集 | `BITMAP_SUBSET_IN_RANGE(BUILD_BITMAP([1,2,3,4,5]), 2, 4)` → `{2,3}` |
| [BITMAP_SUBSET_LIMIT](bitmap-subset-limit.md) | 返回带数量限制的位图子集 | `BITMAP_SUBSET_LIMIT(BUILD_BITMAP([1,2,3,4,5]), 2, 2)` → `{2,3}` |