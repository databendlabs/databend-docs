// Copyright 2024 DatabendLabs.
import { FC, ReactElement, ReactNode } from "react";
import styles from "./styles.module.scss";
import Stream from "@site/static/icons/stream.svg";
import Task from "@site/static/icons/task.svg";
import Security from "@site/static/icons/security.svg";
import AI from "@site/static/icons/AI.svg";
import ChangeLog from "@site/static/icons/changelog.svg";
import MCP from "@site/static/icons/mcp.svg";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import $t from "@site/src/utils/tools";
import {
  LightDatabendSingleSvg,
  LightDatabendCloudSingleSvg,
} from "databend-logos";
import Link from "@docusaurus/Link";
import clsx from "clsx";

type WorkflowCard = {
  icon: ReactNode;
  title: string;
  desc: string;
  to: string;
  links: { text: string; to: string }[];
};

const DocsOverview: FC = (): ReactElement => {
  const {
    siteConfig: {
      customFields: { docsHomeLink, isChina },
    },
  } = useDocusaurusContext() as any;

  const cloudAppUrl = isChina
    ? "https://app.databend.cn"
    : "https://app.databend.com";
  const cloudCreditsValue = isChina ? "¥200" : "$200";
  const llmsTxtUrl = `${docsHomeLink}/llms.txt`;

  const connectLinks = [
    { text: $t("BendSQL CLI"), to: "/guides/connect/bendsql" },
    { text: $t("Language Drivers"), to: "/guides/connect/drivers" },
    { text: $t("HTTP Query API"), to: "/guides/connect/http-api" },
    { text: $t("CDC & BI Integrations"), to: "/integrations" },
  ];

  const workflows: WorkflowCard[] = [
    {
      icon: <ChangeLog />,
      title: $t("Load Data"),
      desc: $t(
        "Connect cloud object storage via Stages, bulk-load files with COPY INTO, and export results.",
      ),
      to: "/guides/load-data",
      links: [
        { text: $t("Stages"), to: "/guides/load-data/stages" },
        { text: $t("COPY INTO"), to: "/guides/load-data/copy-into" },
        {
          text: $t("Schema Evolution"),
          to: "/guides/load-data/schema-evolution",
        },
        { text: $t("Unload Data"), to: "/guides/load-data/unload-data" },
      ],
    },
    {
      icon: <Stream />,
      title: $t("Data Pipelines (ETL)"),
      desc: $t(
        "Build transactional incremental pipelines inside Databend without external orchestrators.",
      ),
      to: "/guides/pipelines",
      links: [
        { text: $t("Streams"), to: "/guides/pipelines/streams" },
        { text: $t("Tasks"), to: "/guides/pipelines/tasks" },
        { text: $t("Dynamic Tables"), to: "/guides/pipelines/dynamic-tables" },
        { text: "dbt-databend", to: "/integrations/data-ingestion/dbt" },
      ],
    },
    {
      icon: <Task />,
      title: $t("Data Management"),
      desc: $t(
        "Fork billion-row tables in <1s, restore historical snapshots, reclaim storage, and share data.",
      ),
      to: "/guides/data-management",
      links: [
        {
          text: $t("Zero-Copy Clone"),
          to: "/guides/data-management/zero-copy-clone",
        },
        { text: $t("Time Travel"), to: "/guides/data-management/time-travel" },
        { text: $t("Maintenance"), to: "/guides/data-management/maintenance" },
        {
          text: $t("Data Sharing"),
          to: "/guides/data-management/data-sharing",
        },
      ],
    },
    {
      icon: <AI />,
      title: $t("Analytics & Search"),
      desc: $t(
        "Run ANSI SQL analytics, full-text inverted indexes, HNSW vector search, and geo queries on one copy.",
      ),
      to: "/guides/query",
      links: [
        { text: $t("SQL Analytics"), to: "/guides/query/sql-analytics" },
        {
          text: $t("Full-Text & JSON Search"),
          to: "/guides/query/json-search",
        },
        { text: $t("Vector Search"), to: "/guides/query/vector-db" },
        {
          text: $t("Indexes & Acceleration"),
          to: "/guides/query/acceleration",
        },
      ],
    },
    {
      icon: <MCP />,
      title: $t("AI Agents"),
      desc: $t(
        "Connect coding and data agents via Skills, MCP Safe Mode, Cloud API, and Arrow Flight UDFs.",
      ),
      to: "/guides/ai-agents",
      links: [
        { text: $t("Agent Skills"), to: "/guides/ai-agents/agent-skills" },
        {
          text: $t("MCP Integration"),
          to: "/guides/ai-agents/mcp-integration",
        },
        { text: $t("Cloud API"), to: "/guides/ai-agents/cloud-api" },
        {
          text: $t("AI Document Pipeline"),
          to: "/guides/ai-agents/document-pipeline",
        },
      ],
    },
    {
      icon: <Security />,
      title: $t("Security"),
      desc: $t(
        "Enforce least-privilege RBAC, inherited PII masking, network/UDF egress rules, and SQL audit trails.",
      ),
      to: "/guides/security",
      links: [
        {
          text: $t("Access Control"),
          to: "/guides/security/access-control",
        },
        {
          text: $t("Masking Policy"),
          to: "/guides/security/masking-policy",
        },
        {
          text: $t("External Access"),
          to: "/guides/security/external-access-integration",
        },
        {
          text: $t("Audit Trail"),
          to: "/guides/security/audit-trail",
        },
      ],
    },
  ];

  const footerLinks = [
    { text: $t("Performance Benchmarks"), to: "/guides/benchmark" },
    { text: $t("Migrate from Snowflake / MySQL"), to: "/tutorials/migrate" },
    { text: $t("SQL Reference"), to: "/sql" },
    { text: $t("Tutorials"), to: "/tutorials" },
    { text: $t("Engine Architecture"), to: "/developer/architecture" },
    { text: "llms.txt", to: llmsTxtUrl },
  ];

  return (
    <div className={clsx(styles.outWrap, styles.overviewMarker)}>
      {/* 1. Get Started + Connect strip */}
      <div className={styles.section}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>{$t("Get Started")}</span>
        </div>
        <div className={styles.startGrid}>
          <div className={styles.startCard}>
            <div className={styles.startTop}>
              <div className={styles.startTitleRow}>
                <div className={styles.startBrand}>
                  <LightDatabendCloudSingleSvg width={30} />
                  <span className={styles.startName}>
                    {$t("Databend Cloud")}
                  </span>
                </div>
                <span className={styles.badgePrimary}>
                  {$t("Recommended")}
                </span>
              </div>
              <div className={styles.startDesc}>
                {$t(
                  "Fully managed serverless warehouse with built-in Data Integration, Task Flow, and Cloud Agent.",
                )}
              </div>
              <div className={styles.startMeta}>
                <span>
                  <strong>&lt;500ms</strong> {$t("Cold Start")}
                </span>
                <span>·</span>
                <span>
                  <strong>{cloudCreditsValue}</strong> {$t("Free Credits")}
                </span>
                <span>·</span>
                <span>
                  <strong>SOC 2</strong> Type II
                </span>
              </div>
            </div>
            <div className={styles.startActions}>
              <Link
                className={styles.btnPrimary}
                to={cloudAppUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {$t("Start Free")} →
              </Link>
              <Link className={styles.btnGhost} to="/guides/cloud">
                {$t("Cloud Guide")}
              </Link>
            </div>
          </div>

          <div className={styles.startCard}>
            <div className={styles.startTop}>
              <div className={styles.startTitleRow}>
                <div className={styles.startBrand}>
                  <LightDatabendSingleSvg width={30} />
                  <span className={styles.startName}>{$t("Self-Hosted")}</span>
                </div>
                <span className={styles.badgeNeutral}>
                  {$t("Enterprise & Open Source")}
                </span>
              </div>
              <div className={styles.startDesc}>
                {$t(
                  "Deploy on your own infrastructure and S3-compatible object storage with full data control.",
                )}
              </div>
              <div className={styles.dockerCmd}>
                docker run -d -p 127.0.0.1:8000:8000 datafuselabs/databend
              </div>
            </div>
            <div className={styles.startActions}>
              <Link
                className={styles.btnGhost}
                to="/guides/self-hosted/quickstart"
              >
                {$t("Quick Start")} →
              </Link>
              <Link className={styles.btnGhost} to="/guides/self-hosted">
                {$t("Deployment Guide")}
              </Link>
            </div>
          </div>
        </div>

        <div className={styles.footerBar}>
          <Link to="/guides/connect" className={styles.footerLabel}>
            {$t("Connect to Databend →")}
          </Link>
          {connectLinks.map((l) => (
            <Link key={l.text} to={l.to} className={styles.footerLink}>
              {l.text}
            </Link>
          ))}
        </div>
      </div>

      {/* 2. Core Guides */}
      <div className={clsx(styles.section, styles.sectionDivider)}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>{$t("Core Guides")}</span>
        </div>
        <div className={styles.capGrid}>
          {workflows.map((item) => (
            <div key={item.to} className={styles.capCard}>
              <div className={styles.capTop}>
                <Link to={item.to} className={styles.capHead}>
                  <span className={styles.capIcon}>{item.icon}</span>
                  <span className={styles.capTitle}>{item.title}</span>
                  <span className={styles.capArrow}>→</span>
                </Link>
                <div className={styles.capDesc}>{item.desc}</div>
              </div>
              <div className={styles.capLinks}>
                {item.links.map((l) => (
                  <Link key={l.to} to={l.to} className={styles.capLinkItem}>
                    <span>{l.text}</span>
                    <span className={styles.capChevron}>›</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Compact reference bar */}
      <div className={styles.footerBar}>
        <span className={styles.footerLabel}>{$t("More Resources:")}</span>
        {footerLinks.map((l) => (
          <Link key={l.text} to={l.to} className={styles.footerLink}>
            {l.text}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default DocsOverview;
