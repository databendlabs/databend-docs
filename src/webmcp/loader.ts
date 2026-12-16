export interface Page {
  id: number;
  path: string;
  title: string;
  section: string;
  description?: string;
  category?: string;
}
export interface Heading {
  title: string;
  start: number;
  end: number;
  level: number;
}
interface Details {
  path: string;
  headings: Heading[];
  blocks: { start: number; end: number; context: string }[];
  introducedOrUpdated?: string;
}
interface Manifest {
  catalog: Page[];
  shards: { id: number; sections: string[]; examples: number }[];
}
export async function load<T>(key: string): Promise<T> {
  const response = await fetch(`/webmcp/${key}.json`);
  if (!response.ok) throw new Error();
  return response.json();
}
let manifest: Promise<Manifest> | undefined;
export function directory() {
  return (manifest ??= load<Manifest>("manifest").catch((e) => {
    manifest = undefined;
    throw e;
  }));
}
export function summary({ path, title, section, description, category }: Page) {
  return {
    path,
    title,
    section,
    category,
    description,
    url: new URL(encodePath(path), location.origin).href,
  };
}
function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}
// Only fetch paths taken from the published catalog, never caller-provided URLs.
export async function read(page: Page) {
  const [meta, response] = await Promise.all([
    load<Details>(`page-${page.id}`),
    fetch(encodePath(page.path === "/" ? "/index" : page.path) + ".md"),
  ]);
  if (
    !response.ok ||
    meta.path !== page.path ||
    response.headers.get("content-type")?.includes("text/html")
  )
    throw new Error();
  const markdown = await response.text();
  return { ...meta, markdown };
}
export function matches(query: string, ...values: (string | undefined)[]) {
  const body = values.join(" ").toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => body.includes(word));
}
export function paginate<T>(items: T[], offset = 0, limit = 10) {
  return {
    total: items.length,
    results: items.slice(offset, offset + limit),
    nextOffset: offset + limit < items.length ? offset + limit : null,
  };
}
