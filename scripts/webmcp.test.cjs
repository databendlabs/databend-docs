const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {
  analyze,
  buildIndex,
  releases,
} = require("../src/plugins/webmcp-index.cjs");

test("Markdown sections include children and ignore headings in code", () => {
  const source =
    "## 示例\r\n### Nested\r\nExample\r\n```sql\r\n## literal\r\nSELECT 1;\r\n```\r\n## Next";
  const { headings, blocks } = analyze(source);
  assert.deepEqual(
    headings.map((h) => h.title),
    ["示例", "Nested", "Next"],
  );
  assert.equal(headings[0].end, headings[2].start);
  assert.equal(blocks[0].context, "Example");
  assert.equal(
    source.slice(blocks[0].start, blocks[0].end).trim(),
    "## literal\r\nSELECT 1;",
  );
});

test("only published version headings define release entries", () => {
  const rows = releases({
    path: "/release-notes",
    markdown:
      "## Jan (v1.2.9)\n## Changes\nA\n</StepContent>\n## Feb (v1.2.10-nightly)\nB",
  });
  assert.deepEqual(
    rows.map((r) => r.version),
    ["v1.2.9", "v1.2.10-nightly"],
  );
  assert.equal(rows[0].notes, "## Changes\nA");
  assert.equal(rows[1].notes, "B");
});

test("exclude category pages and syntax templates from SQL results", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-webmcp-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const group = "/sql/sql-functions/test";
  buildIndex(dir, [
    { path: group, title: "Group", markdown: "" },
    {
      path: group + "/fn",
      title: "FN",
      markdown:
        "## Syntax\n```sql\nFN()\n```\n## 示例\n```sql\nSELECT FN();\n```",
    },
  ]);
  const load = (name) =>
    JSON.parse(
      fs.readFileSync(path.join(dir, "webmcp", name + ".json"), "utf8"),
    );
  assert.deepEqual(
    load("functions").map((p) => p.title),
    ["FN"],
  );
  assert.deepEqual(
    load("examples-0").map((e) => e.sql),
    ["SELECT FN();"],
  );
});
