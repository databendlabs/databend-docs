const fs = require("node:fs");
const path = require("node:path");

// Keep Markdown offsets rather than duplicating entire documents in the index.
function analyze(markdown) {
  const headings = [],
    blocks = [];
  let fence,
    offset = 0,
    context = "";
  for (const line of markdown.split("\n")) {
    const marker = line.trimEnd().match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1].startsWith(fence.marker) && !marker[2].trim()) {
        if (fence.sql)
          blocks.push({
            start: fence.start,
            end: offset,
            context: fence.context,
          });
        fence = undefined;
      }
    } else if (marker) {
      fence = {
        marker: marker[1],
        start: offset + line.length + 1,
        sql: /^\s*(sql|mysql|databend)\b/i.test(marker[2]),
        context,
      };
    } else {
      const heading = line.trimEnd().match(/^\s{0,3}(#{1,6})\s+(.+)/);
      if (heading) {
        headings.push({
          level: heading[1].length,
          title: heading[2].replace(/\s*\{#.*?\}\s*$/, "").trim(),
          start: offset,
        });
        context = "";
      } else if (line.trim() && !/^\s*</.test(line))
        context = line.trim().slice(0, 300);
    }
    offset += line.length + 1;
  }
  for (const [i, h] of headings.entries()) {
    h.end =
      headings.slice(i + 1).find((next) => next.level <= h.level)?.start ??
      markdown.length;
  }
  return { headings, blocks };
}

function releases(page) {
  const { markdown, path: source } = page;
  if (source !== "/release-notes") {
    const version = source.match(/\/(v\d+\.\d+\.\d+)$/)?.[1];
    return version ? [{ version, source, notes: markdown }] : [];
  }
  // The generated page includes both stable and nightly tags. Do not index raw drafts.
  const tags = [
    ...markdown.matchAll(/^## [^\n]*?\((v\d+\.\d+\.\d+[^)\s]*)\)\s*$/gm),
  ];
  return tags.map(([heading, version], i) => ({
    version,
    source,
    notes: markdown
      .slice(tags[i].index + heading.length, tags[i + 1]?.index)
      .split("</StepContent>")[0]
      .trim(),
  }));
}

function buildIndex(outDir, pages) {
  const dest = path.join(outDir, "webmcp");
  fs.mkdirSync(dest, { recursive: true });
  const save = (name, data) =>
    fs.writeFileSync(path.join(dest, `${name}.json`), JSON.stringify(data));
  const paths = new Set(pages.map((p) => path.posix.dirname(p.path)));
  const catalog = [],
    functions = [],
    commands = [],
    notes = [],
    shards = [];
  let search = [],
    examples = [],
    size = 0;
  function flush() {
    if (!search.length) return;
    const id = shards.length;
    save(`text-${id}`, search);
    save(`examples-${id}`, examples);
    shards.push({
      id,
      sections: [...new Set(search.map((row) => catalog[row.id].section))],
      examples: examples.length,
    });
    search = [];
    examples = [];
    size = 0;
  }
  for (const page of [...pages].sort((a, b) => a.path.localeCompare(b.path))) {
    const { markdown, path: route, title, description } = page;
    const [, section, group, category] = route.split("/");
    const id = catalog.length;
    const { headings, blocks } = analyze(markdown);
    const version = markdown.match(
      /<FunctionDescription\b[^>]*?\b(v\d+\.\d+\.\d+(?:-nightly)?)/,
    )?.[1];
    const row = {
      id,
      path: route,
      title,
      section,
      description: description?.slice(0, 240),
    };
    catalog.push(row);
    save(`page-${id}`, {
      path: route,
      headings,
      blocks,
      introducedOrUpdated: version,
    });
    if (section === "sql" && category && !paths.has(route)) {
      if (group === "sql-functions" && route.split("/").length >= 5)
        functions.push({ ...row, category });
      if (group === "sql-commands") commands.push({ ...row, category });
    }
    if (section === "release-notes") notes.push(...releases(page));
    if (
      size > 260000 ||
      (search.length && catalog[search[0].id].section !== section)
    )
      flush();
    search.push({ id, text: markdown.toLowerCase().replace(/\s+/g, " ") });
    size += markdown.length;
    for (const block of blocks) {
      const parents = headings.filter(
        (h) => h.start < block.start && h.end >= block.end,
      );
      if (
        parents.some(
          (h) =>
            /^(syntax\b|语法)/i.test(h.title),
        )
      )
        continue;
      examples.push({
        id,
        section: parents.at(-1)?.title,
        context: block.context,
        sql: markdown.slice(block.start, block.end).trim(),
      });
    }
  }
  flush();
  save("manifest", { catalog, shards });
  save("functions", functions);
  save("commands", commands);
  save("releases", notes);
  console.log(
    `[webmcp] ${catalog.length} pages, ${functions.length} functions, ${commands.length} commands, ${notes.length} releases`,
  );
}
module.exports = { buildIndex, analyze, releases };
