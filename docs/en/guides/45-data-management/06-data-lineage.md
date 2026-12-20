---
title: Data Lineage
sidebar_label: Data Lineage
---

import FunctionDescription from '@site/src/components/FunctionDescription';
import EEFeature from '@site/src/components/EEFeature';

<FunctionDescription description="Introduced or updated: v1.2.935"/>

<EEFeature featureName='Data Lineage'/>

Data Lineage tracks how data flows between upstream and downstream tables, views, stages, and derived columns so teams and AI agents can assess schema-change impact and verify pipeline provenance.

## 1. Enable Data Lineage {/* #enable-data-lineage */}

Databend Cloud enables lineage automatically (**Data → Databases → table → Lineage** tab). On Self-Hosted deployments, enable `[lineage]` in `databend-query.toml` on every Query node and restart (see [Query Configurations](/guides/self-hosted/references/node-config/query-config#lineage-section)):

```toml title="databend-query.toml"
[lineage]
on = true
# Optional retention window in hours (retained permanently by default)
# retention = 720
```

Once enabled, Databend automatically records object-level and column-level edges created by `CREATE TABLE ... AS SELECT`, `CREATE VIEW`, `INSERT ... SELECT`, multi-table `INSERT`, `REPLACE`, `MERGE`, and `COPY INTO` (streams resolve to their backing tables).

## 2. Query Lineage in SQL (`GET_LINEAGE`)

Use the [`GET_LINEAGE`](/sql/sql-functions/table-functions/get-lineage) table function (`'TABLE'` or `'COLUMN'` domain, `'UPSTREAM'` or `'DOWNSTREAM'` direction, up to `5` hops):

```sql
-- 1. Upstream table/view/stage dependencies (2 hops)
SELECT distance, source_object_database, source_object_name, target_object_name
FROM GET_LINEAGE('analytics.agg_customer_sales', 'TABLE', 'UPSTREAM', 2)
ORDER BY distance;

-- 2. Column-level provenance for a derived metric or segment
SELECT distance, source_object_name, source_column_name, target_object_name, target_column_name
FROM GET_LINEAGE('analytics.customer_segments.segment', 'COLUMN', 'UPSTREAM', 2)
ORDER BY distance;

-- 3. Backfill views created before lineage was enabled (requires global SUPER)
REFRESH LINEAGE FOR ALL VIEWS DRY RUN;
REFRESH LINEAGE FOR ALL VIEWS;
```

## 3. OpenMetadata Integration & Limits

- **Export to OpenMetadata**: Push Databend schemas and table/column lineage to [OpenMetadata](https://open-metadata.org) with [databend-openmetadata-ingestion](https://github.com/databendcloud/databend-openmetadata-ingestion) (run `metadata` before `lineage` so endpoint entities exist first).
- **Limits**: `GET_LINEAGE` traverses up to 5 hops, excludes `system` and `information_schema` sources, records stages at the object level only, stops at external-catalog boundaries, and returns only objects visible to the active role.
