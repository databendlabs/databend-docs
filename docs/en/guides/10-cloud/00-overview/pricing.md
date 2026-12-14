---
title: Pricing & Billing
---

Your costs on Databend Cloud consist of the following components: warehouses, storage, cloud service, and service hosting fees. This page contains information about the pricing of each component and how the billing works.

## Databend Cloud Pricing

This section provides pricing information on warehouse, storage, cloud service, and service hosting.

### Warehouse Pricing

Your warehouses incur costs when they are running (specifically, when in the Running state). The cost depends on the warehouse\'s size and running time. **Billing is calculated on a per-second basis**. For example, if you have a warehouse running for three seconds, you will be charged for that exact duration.

The size of a warehouse refers to the maximum number of concurrent queries it can handle, and prices vary based on the different sizes available and the Databend Cloud edition you use.

| Size    | Hourly Cost (Personal) | Hourly Cost (Business) | Per-Second Cost (Personal) | Per-Second Cost (Business) |
| ------- | ---------------------- | ---------------------- | -------------------------- | -------------------------- |
| XSmall  | $1.00                  | $1.50                  | $0.000277778               | $0.000416667               |
| Small   | $2.00                  | $3.00                  | $0.000555556               | $0.000833333               |
| Medium  | $4.00                  | $6.00                  | $0.001111111               | $0.001666667               |
| Large   | $8.00                  | $12.00                 | $0.002222222               | $0.003333333               |
| XLarge  | $16.00                 | $24.00                 | $0.004444444               | $0.006666667               |
| 2XLarge | $32.00                 | $48.00                 | $0.008888889               | $0.013333333               |
| 3XLarge | $64.00                 | $96.00                 | $0.017777778               | $0.026666667               |
| 4XLarge | $128.00                | $192.00                | $0.035555556               | $0.053333333               |
| 5XLarge | $256.00                | $384.00                | $0.071111111               | $0.106666667               |
| 6XLarge | $512.00                | $768.00                | $0.142222222               | $0.213333333               |

:::tip[Not sure which size to choose?]
See how Small, Medium, and Large warehouses perform on the same workload on the [TPC-H SF1000 (1TB) Warehouse Size Benchmark](/guides/benchmark/tpch-sf1000) page.

**Dataset Scale:** TPC-H Scale Factor 1000 (SF1000) represents approximately 1TB of generated data, containing about 6 billion rows across the 8 standard TPC-H tables.

:::note[Overview]
| Warehouse Size | Total Time | Speedup vs. Small |
| -------------- | ---------: | ----------------: |
| Small | 539.73 s | 1.00x |
| Medium | 311.88 s | 1.73x |
| Large | 161.78 s | 3.34x |

:::

A suspended warehouse does not consume any resources. By default, Databend Cloud automatically suspends a warehouse after five minutes of inactivity to save resources and costs. You can adjust or disable this automatic suspension feature according to your preferences.

### Storage Pricing

Your data in Databend Cloud is physically stored in Amazon S3. Storage costs in Databend Cloud are based on Amazon S3's pricing. Both the Personal Edition and Business Edition cost $0.023 per gigabyte (GB) per month.

| Edition          | Price per GB per Month |
| ---------------- | ---------------------- |
| Personal Edition | $0.023                 |
| Business Edition | $0.023                 |

**Storage usage includes:**

- Table data, indexes, and related metadata.
- Historical data that Time Travel retains.
- Files in internal stages.
- Previous versions of objects if object versioning is enabled.
- Other data that occupies space in object storage.

:::note

Data retention policies and object storage lifecycle rules can delay the release of storage space after you delete data. The data still counts toward your storage usage until the space is released.

Even after the Time Travel retention period ends and `VACUUM` removes the data, object storage may still retain previous versions of the files. If so, contact the Databend Cloud team before those versions expire to request help with data recovery.

:::

Storage requests to Amazon S3 on AWS are also billed. The price depends on the request type.

| Request Type   | Price per 1,000 Requests |
| -------------- | ------------------------ |
| Read requests  | $0.0004                  |
| Write requests | $0.005                   |

### Cloud Service Pricing

The cloud service fee currently includes fees for the API requests. Each time you run a SQL query with Databend Cloud, a REST API request is sent to the `databend-query` through the [Databend HTTP handler](/developer/apis/http). In the Personal Edition, you are billed $1 for every 10,000 API requests, while in the Business Edition, the cost is $2 for every 10,000 API requests.

| Edition          | Cost per 10,000 API Requests |
| ---------------- | ---------------------------- |
| Personal Edition | $1.00                        |
| Business Edition | $2.00                        |

### Service Hosting Pricing

Service hosting fees apply to the Data Integration service. Unlike a warehouse, a Data Integration service typically runs continuously (24/7) until you stop it. Billing follows the same model as warehouses: it is calculated on a **per-second basis** according to the actual running time, and the price depends on the service size and the Databend Cloud edition you use.

Service sizes are derived from the Warehouse XSmall. The monthly cost shown below is an estimate based on continuous 24/7 operation (720 hours per month, assuming one month is calculated as 30 days) and is provided for reference only.

| Size    | Hourly Cost (Personal) | Hourly Cost (Business) | Monthly Cost (Personal, 24/7) | Monthly Cost (Business, 24/7) |
| ------- | ---------------------- | ---------------------- | ----------------------------- | ----------------------------- |
| 4XSmall | $0.125                 | $0.1875                | $90                           | $135                          |
| 3XSmall | $0.25                  | $0.375                 | $180                          | $270                          |
| 2XSmall | $0.50                  | $0.75                  | $360                          | $540                          |

## Example-1:

These examples assume a 30-day month and 1 TB = 1024 GB. Example 1 assumes one 20-minute query each day. Example 2 assumes 50,000 API calls each day. Monthly totals use unrounded daily costs. Storage costs and totals are rounded to two decimal places.

import BillingExample from '@site/src/components/BillingExample';

{/* https://github.com/databendlabs/databend-docs/blob/main/src/components/BillingExample/index.tsx */}

<BillingExample example={1} />

## Example-2:

{/* https://github.com/databendlabs/databend-docs/blob/main/src/components/BillingExample/index.tsx */}

<BillingExample example={2} />

## Databend Cloud Billing

The billing period is set for every calendar month, starting from the 1st day to the last day of the month. For your first month, the billing period will begin on the day your organization was created.

To check your billing details, go to **Manage** and then click on **Billing**. From there, you can review your bills and link a credit card for payment.

When billing users, Databend Cloud applies vouchers first. If multiple vouchers are available, the system prioritizes deduction from the voucher with the earliest expiration date. Please ensure vouchers are used before their expiration date.
