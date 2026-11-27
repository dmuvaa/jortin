/**
 * Turns the Markdown blog posts in content/blog/ into Sanity "post" documents
 * (Portable Text), so articles can be written and reviewed in git and then
 * published to the CMS with sanity/publish-blog.ts (same rules as the Studio paste).
 *
 * Supported: front matter, ## and ### headings, paragraphs, bullet and
 * numbered lists, > quotes, pipe tables, **bold**, *italic*, `code`, [links](url).
 */

export interface PostMeta {
  category?: string;
  mainImage?: string;
  mainImageAlt?: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string;
  author?: string;
  seoTitle?: string;
  seoDescription?: string;
}

type Span = { _type: "span"; _key: string; text: string; marks: string[] };
type MarkDef = { _type: "link"; _key: string; href: string };
export type Block = {
  _type: "block";
  _key: string;
  style: "normal" | "h2" | "h3" | "blockquote";
  children: Span[];
  markDefs: MarkDef[];
  listItem?: "bullet" | "number";
  level?: number;
};
export type Table = {
  _type: "table";
  _key: string;
  headerRows: number;
  rows: { _type: "row"; _key: string; cells: { _type: "cell"; _key: string; value: Block[] }[] }[];
};

export interface SanityPost extends PostMeta {
  _id: string;
  _type: "post";
  slug: string;
  body: (Block | Table)[];
}

/** Split `---` front matter (simple key: value lines) from the body. */
export function parseFrontMatter(source: string): { meta: Record<string, string>; body: string } {
  const text = source.replace(/\r\n/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = /^([A-Za-z][\w]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
  }
  return { meta, body: text.slice(m[0].length) };
}

/** Stable keys so re-publishing produces the same document. */
function keyer(prefix: string) {
  let n = 0;
  return () => `${prefix}${(n++).toString(36)}`;
}

/** Inline Markdown to spans + link mark definitions. */
export function inlineToSpans(text: string, nextKey: () => string, marks: string[] = [], defs: MarkDef[] = []): { spans: Span[]; markDefs: MarkDef[] } {
  const spans: Span[] = [];
  const re = /(`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*?)\*|_([^_\s][^_]*?)_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const push = (t: string, ms: string[]) => {
    if (!t) return;
    spans.push({ _type: "span", _key: nextKey(), text: t, marks: ms });
  };
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index), marks);
    if (m[2] !== undefined) push(m[2], [...marks, "code"]);
    else if (m[3] !== undefined) spans.push(...inlineToSpans(m[3], nextKey, [...marks, "strong"], defs).spans);
    else if (m[4] !== undefined) {
      const def: MarkDef = { _type: "link", _key: nextKey(), href: m[5] };
      defs.push(def);
      spans.push(...inlineToSpans(m[4], nextKey, [...marks, def._key], defs).spans);
    } else {
      spans.push(...inlineToSpans(m[6] ?? m[7], nextKey, [...marks, "em"], defs).spans);
    }
    last = m.index + m[0].length;
  }
  push(text.slice(last), marks);
  if (spans.length === 0) spans.push({ _type: "span", _key: nextKey(), text: "", marks: [] });
  return { spans, markDefs: defs };
}

function block(text: string, style: Block["style"], nextKey: () => string, list?: { listItem: "bullet" | "number"; level: number }): Block {
  const { spans, markDefs } = inlineToSpans(text, nextKey, [], []);
  return { _type: "block", _key: nextKey(), style, children: spans, markDefs, ...(list ?? {}) };
}

/** Markdown body to Portable Text. */
export function markdownToPortableText(markdown: string, keyPrefix = "k"): (Block | Table)[] {
  const nextKey = keyer(keyPrefix);
  const out: (Block | Table)[] = [];
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push(block(para.join(" ").trim(), "normal", nextKey));
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) { flush(); continue; }

    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) { flush(); out.push(block(heading[2], heading[1].length === 2 ? "h2" : "h3", nextKey)); continue; }

    if (line.startsWith(">")) { flush(); out.push(block(line.replace(/^>\s?/, ""), "blockquote", nextKey)); continue; }

    const bullet = /^(\s*)[-*]\s+(.*)$/.exec(raw);
    const numbered = /^(\s*)\d+[.)]\s+(.*)$/.exec(raw);
    if (bullet || numbered) {
      flush();
      const m = (bullet ?? numbered)!;
      out.push(block(m[2].trim(), "normal", nextKey, { listItem: bullet ? "bullet" : "number", level: 1 + Math.floor(m[1].length / 2) }));
      continue;
    }

    if (line.startsWith("|") && i + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[i + 1].trim())) {
      flush();
      const rowsText: string[] = [line];
      i += 2; // skip the separator
      while (i < lines.length && lines[i].trim().startsWith("|")) rowsText.push(lines[i++].trim());
      i -= 1;
      const cellsOf = (row: string) => row.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      out.push({
        _type: "table",
        _key: nextKey(),
        headerRows: 1,
        rows: rowsText.map((row) => ({
          _type: "row",
          _key: nextKey(),
          cells: cellsOf(row).map((cell) => ({ _type: "cell", _key: nextKey(), value: [block(cell, "normal", nextKey)] })),
        })),
      });
      continue;
    }

    para.push(line);
  }
  flush();
  return out;
}

/** A Markdown file to a Sanity post document with a stable id. */
export function markdownToPost(source: string): SanityPost {
  const { meta, body } = parseFrontMatter(source);
  for (const field of ["title", "slug", "excerpt", "publishedAt"] as const) {
    if (!meta[field]) throw new Error(`Blog post is missing "${field}" in its front matter`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug)) throw new Error(`Invalid slug "${meta.slug}"`);
  if (Number.isNaN(Date.parse(meta.publishedAt))) throw new Error(`Invalid publishedAt "${meta.publishedAt}"`);
  return {
    _id: `post-${meta.slug}`,
    _type: "post",
    title: meta.title,
    slug: meta.slug,
    excerpt: meta.excerpt,
    publishedAt: new Date(meta.publishedAt).toISOString(),
    ...(meta.author ? { author: meta.author } : {}),
    ...(meta.category ? { category: meta.category } : {}),
    ...(meta.mainImage ? { mainImage: meta.mainImage, mainImageAlt: meta.mainImageAlt ?? "" } : {}),
    ...(meta.seoTitle ? { seoTitle: meta.seoTitle } : {}),
    ...(meta.seoDescription ? { seoDescription: meta.seoDescription } : {}),
    body: markdownToPortableText(body),
  };
}
