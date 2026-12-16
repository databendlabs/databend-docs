import {
  directory,
  load,
  matches,
  paginate,
  read,
  summary,
  type Page,
} from "./loader";
import { InputError, integer, text, type Tool, type Args } from "./register";

const normalize = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[\s_`()-]+/g, "");
const sectionNames = [
  "guides",
  "sql",
  "tutorials",
  "developer",
  "integrations",
  "release-notes",
  "dev",
];
interface Example {
  id: number;
  section?: string;
  context: string;
  sql: string;
}
interface Release {
  source: string;
  version: string;
  notes: string;
}
const compareVersion = (a: string, b: string) => {
  const parts = (s: string) =>
    s.replace(/^v/, "").split("-")[0].split(".").map(Number);
  const [x, y, z] = parts(a),
    [i, j, k] = parts(b);
  return x - i || y - j || z - k;
};

// Scan only relevant sections and bound concurrent fetches and transient memory.
async function search(args: Args, examples: boolean) {
  const { catalog, shards } = await directory();
  const query = String(args.query).trim().toLowerCase();
  const selected = shards.filter(
    (s) =>
      (!examples || s.examples) &&
      (!args.section || s.sections.includes(String(args.section))),
  );
  const results: { score: number; page: Page; example?: Example }[] = [];
  for (let i = 0; i < selected.length; i += 4) {
    await Promise.all(
      selected.slice(i, i + 4).map(async ({ id }) => {
        const rows = await load<(Example | { id: number; text: string })[]>(
          `${examples ? "examples" : "text"}-${id}`,
        );
        for (const row of rows) {
          const page = catalog[row.id];
          const body =
            "text" in row
              ? row.text
              : [row.section, row.context, row.sql].join(" ");
          if (!matches(query, page.title, page.path, body)) continue;
          const score =
            normalize(page.title) === normalize(query)
              ? 4
              : matches(query, page.title)
                ? 3
                : body.toLowerCase().includes(query)
                  ? 2
                  : 1;
          results.push({
            score,
            page,
            example: "sql" in row ? row : undefined,
          });
        }
      }),
    );
  }
  results.sort((a, b) => b.score - a.score || a.page.id - b.page.id);
  const window = paginate(
    results,
    Number(args.offset || 0),
    Number(args.limit || 5),
  );
  return {
    ...window,
    results: window.results.map(({ page, example }) => ({
      ...summary(page),
      ...(example && {
        heading: example.section,
        context: example.context,
        sql: example.sql.slice(0, 2400),
        truncated: example.sql.length > 2400,
      }),
    })),
  };
}

export function tools(cn: boolean): Tool[] {
  const t = (zh: string, en: string) => (cn ? zh : en);
  const query = text(
    t(
      "关键词，空格分隔的词须全部匹配。",
      "Space-separated keywords; all must match.",
    ),
  );
  const section = text(
    t("限定文档栏目。", "Restrict to this documentation area."),
    sectionNames,
  );
  const offset = integer(
    t(
      "从零开始，续读时传上次返回的 nextOffset。",
      "Zero-based offset. Continue with nextOffset.",
    ),
    10000000,
  );
  const limit = integer(
    t("最多返回的条数，默认 5。", "Maximum results. Default: 5."),
    10,
    1,
  );
  const paging = { offset, limit };
  const reading = {
    heading: text(
      t("章节标题，使用 outline 中的标题。", "Section title from outline."),
    ),
    offset,
    maxCharacters: integer(
      t("最多读取的字符数，默认 6000。", "Character limit. Default: 6000."),
      12000,
      1,
    ),
  };
  async function documentResult(args: Args, current: boolean) {
    const { catalog } = await directory();
    const path =
      decodeURIComponent(
        current ? location.pathname : String(args.path),
      ).replace(/\/$/, "") || "/";
    const page = catalog.find((p) => p.path === path);
    if (!page)
      throw new InputError(
        t(
          "未找到该文档，请使用 search_docs 返回的路径。",
          "Document not found. Use a path returned by search_docs.",
        ),
      );
    const { markdown, headings, introducedOrUpdated } = await read(page);
    const outline = headings.map((h) => h.title);
    const heading = headings.find(
      (h) =>
        args.heading && normalize(h.title) === normalize(String(args.heading)),
    );
    if (args.heading && !heading)
      return {
        ...summary(page),
        outline,
        error: t(
          "未找到章节，请从目录中选择。",
          "Section not found. Choose a heading from outline.",
        ),
      };
    const content = heading
      ? markdown.slice(heading.start, heading.end)
      : markdown;
    const start = Number(args.offset || 0),
      end = start + Number(args.maxCharacters || 6000);
    const visible = current
      ? Array.from(document.querySelectorAll("article :is(h2,h3,h4)"))
          .filter((h) => h.getBoundingClientRect().top <= 130)
          .at(-1)
      : undefined;
    return {
      ...summary(page),
      introducedOrUpdated,
      outline,
      currentSection: visible?.textContent?.replace(/​/g, "").trim(),
      content: content.slice(start, end),
      nextOffset: end < content.length ? end : null,
    };
  }
  function sqlTool(fn: boolean): Tool {
    return {
      name: fn ? "get_sql_function" : "get_sql_command",
      description: fn
        ? t(
            "查询 Databend 函数语法、参数、返回类型和示例。版本标记表示引入或更新，不是最低版本。",
            "Look up Databend function syntax, parameters, return type and examples. Version markers indicate introduction or update, not minimum versions.",
          )
        : t(
            "查询 Databend SQL 命令的官方语法、参数与示例。名称有歧义时返回候选项。",
            "Look up official Databend command syntax, options and examples. Ambiguous names return candidates.",
          ),
      fields: {
        name: text(
          fn
            ? t("函数名，如 DATE_TRUNC。", "Function name, e.g. DATE_TRUNC.")
            : t(
                "命令名，如 COPY INTO <table>。",
                "Command name, e.g. COPY INTO <table>.",
              ),
        ),
      },
      required: ["name"],
      async run({ name }) {
        const pages = await load<Page[]>(fn ? "functions" : "commands");
        const key = normalize(String(name));
        if (!key)
          throw new InputError(t("请输入有效名称。", "Enter a valid name."));
        const exact = pages.filter((p) => normalize(p.title) === key);
        const candidates = exact.length
          ? exact
          : pages.filter(
              (p) =>
                normalize(p.title).includes(key) ||
                normalize(p.path.split("/").at(-1)!).includes(key),
            );
        if (candidates.length !== 1)
          return {
            total: candidates.length,
            candidates: candidates.slice(0, 12).map(summary),
          };
        const page = candidates[0];
        const { markdown, headings, blocks, introducedOrUpdated } =
          await read(page);
        function extract(pattern: RegExp) {
          const h = headings.find((h) => pattern.test(h.title));
          if (h) return markdown.slice(h.start, h.end).slice(0, 2400).trim();
        }
        const syntax = extract(/^(syntax|语法)/i);
        const examples = blocks
          .filter(
            (b) =>
              !headings.some(
                (h) =>
                  h.start < b.start &&
                  h.end >= b.end &&
                  /^(syntax|语法)/i.test(h.title),
              ),
          )
          .slice(0, 2)
          .map((b) => ({
            context: b.context,
            sql: markdown.slice(b.start, b.end).trim().slice(0, 1800),
            truncated: b.end - b.start > 1800,
          }));
        return {
          ...summary(page),
          introducedOrUpdated,
          syntax,
          parameters: extract(
            /^(arguments|parameters|options|参数|关键参数|选项)/i,
          ),
          returnType: extract(/^(return|output|返回|输出)/i),
          examples,
          outline: headings.map((h) => h.title),
          more: t(
            "内容为节选，使用 get_document 查看完整章节。",
            "Excerpts only. Use get_document for complete sections.",
          ),
        };
      },
    };
  }
  const version = {
    ...text(
      t(
        "版本号，如 v1.2.700，包含边界，同号 nightly 也纳入。",
        "Inclusive numeric version, e.g. v1.2.700. Includes matching nightly builds.",
      ),
    ),
    pattern: "^v?[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}$",
  };
  return [
    {
      name: "search_docs",
      description: t(
        "全文搜索 Databend 官方文档，包括指南、SQL、驱动、集成与教程。",
        "Search Databend documentation including guides, SQL, drivers, integrations and tutorials.",
      ),
      fields: { query, section, ...paging },
      required: ["query"],
      run: (a) => search(a, false),
    },
    {
      name: "get_document",
      description: t(
        "按本站路径分页读取官方 Markdown，可指定章节。",
        "Read published Markdown by site path, optionally by heading and offset.",
      ),
      fields: {
        path: text(
          t(
            "search_docs 返回的 path，不是完整网址。",
            "Path returned by search_docs, not an absolute URL.",
          ),
        ),
        ...reading,
      },
      required: ["path"],
      run: (a) => documentResult(a, false),
    },
    {
      name: "get_current_document",
      description: t(
        "读取当前文档、目录和阅读位置，可按章节分页。",
        "Read the current documentation page with outline and reading position. Supports sections and pagination.",
      ),
      fields: reading,
      run: (a) => documentResult(a, true),
    },
    sqlTool(true),
    sqlTool(false),
    {
      name: "list_sql_functions",
      description: t(
        "列出 SQL 函数及可用分类，可按分类和名称筛选。",
        "List SQL functions and available categories. Filter by category and name.",
      ),
      fields: {
        category: text(
          t(
            "分类标识，如 datetime-functions。",
            "Category ID, e.g. datetime-functions.",
          ),
        ),
        query,
        ...paging,
      },
      async run(a) {
        const rows = await load<Page[]>("functions");
        return {
          categories: [...new Set(rows.map((p) => p.category))],
          ...paginate(
            rows
              .filter(
                (p) =>
                  (!a.category || p.category === a.category) &&
                  matches(String(a.query || ""), p.title),
              )
              .map(summary),
            Number(a.offset || 0),
            Number(a.limit || 5),
          ),
        };
      },
    },
    {
      name: "search_sql_examples",
      description: t(
        "搜索文档中的 SQL 示例，返回上下文与来源。仅供阅读，不执行 SQL。",
        "Find official SQL example excerpts with context and sources. Does not execute SQL.",
      ),
      fields: { query, section, ...paging },
      required: ["query"],
      run: (a) => search(a, true),
    },
    {
      name: "search_release_notes",
      description: t(
        "查询已发布的版本记录，可按数字版本范围和关键词筛选。记录不完整，不能据此断定是否支持。",
        "Search published release notes by keyword and numeric version range. Coverage is partial; missing records do not imply incompatibility.",
      ),
      fields: { query, fromVersion: version, toVersion: version, ...paging },
      async run(a) {
        const from = String(a.fromVersion || "0.0.0"),
          to = String(a.toVersion || "999999.999999.999999");
        if (compareVersion(from, to) > 0)
          throw new InputError(
            t(
              "起始版本不能高于结束版本。",
              "Start version must not exceed end version.",
            ),
          );
        const rows = await load<Release[]>("releases");
        const hits = rows
          .filter(
            (r) =>
              compareVersion(r.version, from) >= 0 &&
              compareVersion(r.version, to) <= 0,
          )
          .sort((x, y) => compareVersion(y.version, x.version))
          .flatMap((r) => {
            const lines = r.notes
              .split("\n")
              .filter(
                (line) =>
                  line.trim() &&
                  matches(String(a.query || ""), r.version, line),
              );
            return lines.length
              ? [
                  {
                    version: r.version,
                    path: r.source,
                    url: new URL(r.source, location.origin).href,
                    excerpt: lines.join("\n").slice(0, 1400),
                  },
                ]
              : [];
          });
        return paginate(hits, Number(a.offset || 0), Number(a.limit || 5));
      },
    },
  ];
}
