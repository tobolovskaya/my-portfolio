// Unit tests for the article system. Run with `npm run test:articles` (node:test, no dependencies).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArticle, renderInline, safeHref, ArticleError } from "../lib/markdown.mjs";
import { loadArticles, validateMeta, renderPage, renderSitemap, articleIndex, articlePath } from "../lib/articles.mjs";

const fixtures = fileURLToPath(new URL("./fixtures/valid", import.meta.url));
const validMeta = () => JSON.parse(readFileSync(join(fixtures, "test-article", "meta.json"), "utf8"));

/* ---------- Markdown ---------- */

test("renders the supported subset", () => {
  const { title, subtitle, html } = parseArticle("# Title\n\n*Sub*\n\nA **b** *i* `c`.\nNext line.\n\n## H2\n\n- one\n- [two](https://example.org/x)\n\n### H3\n");
  assert.equal(title, "Title");
  assert.equal(subtitle, "Sub");
  assert.match(html, /<p>A <strong>b<\/strong> <em>i<\/em> <code>c<\/code>\. Next line\.<\/p>/);
  assert.match(html, /<h2>H2<\/h2>/);
  assert.match(html, /<h3>H3<\/h3>/);
  assert.match(html, /<li><a href="https:\/\/example\.org\/x" target="_blank" rel="noopener noreferrer">two<\/a><\/li>/);
});

test("escapes text that is not markup", () => {
  const html = renderInline(`a < b & "c" 'd' > e`, 1);
  assert.equal(html, "a &lt; b &amp; &quot;c&quot; &#39;d&#39; &gt; e");
});

const RAW_HTML = [
  "<script>alert(1)</script>",
  "Hello <img src=x onerror=alert(1)>",
  '<a href="javascript:alert(1)">x</a>',
  "<!-- comment -->",
  "<iframe src=https://example.org></iframe>",
  "text </p><p>",
  "<svg onload=alert(1)>",
  "<SCRIPT SRC=//evil.example></SCRIPT>",
];
for (const bad of RAW_HTML) {
  test(`rejects raw HTML: ${bad}`, () => {
    assert.throws(() => parseArticle(`# T\n\n${bad}\n`), ArticleError);
  });
}

test("rejects raw HTML in the title, subtitle, headings and list items", () => {
  assert.throws(() => parseArticle("# <b>T</b>\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n*<i>s</i>*\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n## <script>x</script>\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n- <img src=x>\n"), ArticleError);
});

test("rejects images and unsupported structure", () => {
  assert.throws(() => parseArticle("# T\n\n![x](https://example.org/a.png)\n"), ArticleError);
  assert.throws(() => parseArticle("No title\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n# Second title\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n#### Too deep\n"), ArticleError);
});

const BAD_LINKS = [
  "javascript:alert(1)",
  "JAVASCRIPT:alert(1)",
  "java\tscript:alert(1)",
  " javascript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:msgbox(1)",
  "http://example.org",
  "//evil.example",
  "file:///etc/passwd",
  "https://user:pass@example.org",
  'https://example.org" onmouseover="alert(1)',
  "https://example.org/<x>",
  "relative/path",
  "https:\\\\evil.example",
  "https://example.org\\@evil.example",
  "/\\evil.example",
  "java\u0000script:alert(1)",
  "https://exa\u0007mple.org",
  "https://example.org\u0085",
  "https://example.org/\u200bpath",
  "https://example.org/\u202egnp.exe",
  "\ufeffhttps://example.org",
  "#bad anchor",
  "",
];
for (const bad of BAD_LINKS) {
  test(`rejects unsafe link: ${JSON.stringify(bad)}`, () => {
    assert.throws(() => safeHref(bad), ArticleError);
  });
}

test("rejects unsafe links inside Markdown", () => {
  assert.throws(() => parseArticle("# T\n\n[x](javascript:alert(1))\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n[x](data:text/html,hi)\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n[x](https://example.org bad)\n"), ArticleError);
  // Backslashes and control characters inside a Markdown link
  assert.throws(() => parseArticle("# T\n\n[x](https:\\\\evil.example)\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n[x](/\\evil.example)\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n[x](java\u0001script:alert(1))\n"), ArticleError);
  assert.throws(() => parseArticle("# T\n\n[x](https://example.org/\u200bx)\n"), ArticleError);
});

test("accepts https, site-relative and anchor links", () => {
  assert.equal(safeHref("https://github.com/tobolovskaya/my-portfolio/pull/36"), "https://github.com/tobolovskaya/my-portfolio/pull/36");
  assert.equal(safeHref("/articles/x/"), "/articles/x/");
  assert.equal(safeHref("#sources"), "#sources");
  // Internal links do not open a new tab
  assert.equal(renderInline("[a](/articles/x/)", 1), '<a href="/articles/x/">a</a>');
});

/* ---------- metadata ---------- */

function withArticle(mutate) {
  const dir = mkdtempSync(join(tmpdir(), "articles-"));
  cpSync(fixtures, dir, { recursive: true });
  mutate(join(dir, "test-article"), dir);
  return dir;
}

test("loads the valid fixture in all three languages", () => {
  const [a] = loadArticles(fixtures);
  assert.equal(a.id, "test-article");
  assert.equal(a.text.uk.title, 'Test title uk & "quotes"');
  assert.deepEqual(Object.keys(a.text), ["nb", "uk", "en"]);
});

const BAD_META = {
  "id differs from folder": (m) => ({ ...m, id: "other" }),
  "uppercase id": (m) => ({ ...m, id: "Test-Article" }),
  "impossible date": (m) => ({ ...m, published: "2027-02-30" }),
  "date in another format": (m) => ({ ...m, published: "01.01.2027" }),
  "updated before published": (m) => ({ ...m, updated: "2026-01-01" }),
  "missing language": (m) => ({ ...m, description: { nb: m.description.nb, en: m.description.en } }),
  "extra language": (m) => ({ ...m, category: { ...m.category, ru: "x" } }),
  "description too short": (m) => ({ ...m, description: { ...m.description, en: "Too short." } }),
  "HTML in a description": (m) => ({ ...m, description: { ...m.description, nb: "<script>alert(1)</script> " + m.description.nb } }),
  "cover path traversal": (m) => ({ ...m, cover: "../../package.json" }),
  "cover with a folder": (m) => ({ ...m, cover: "img/cover.webp" }),
  "cover with the wrong type": (m) => ({ ...m, cover: "og.jpg" }),
  "og image as webp": (m) => ({ ...m, ogImage: "cover.webp" }),
  "missing cover file": (m) => ({ ...m, cover: "missing.webp" }),
  "unknown field": (m) => ({ ...m, script: "alert(1)" }),
};
for (const [name, mutate] of Object.entries(BAD_META)) {
  test(`rejects metadata: ${name}`, () => {
    const dir = withArticle((art) => writeFileSync(join(art, "meta.json"), JSON.stringify(mutate(validMeta()))));
    try {
      assert.throws(() => loadArticles(dir), ArticleError);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("rejects invalid folder names, broken JSON, missing languages and symlinks", () => {
  const cases = [
    (art, dir) => cpSync(art, join(dir, "Bad Name"), { recursive: true }),
    (art) => writeFileSync(join(art, "meta.json"), "{ not json"),
    (art) => rmSync(join(art, "uk.md")),
    (art) => {
      rmSync(join(art, "cover.webp"));
      symlinkSync("/etc/hostname", join(art, "cover.webp"));
    },
  ];
  for (const mutate of cases) {
    const dir = withArticle(mutate);
    try {
      assert.throws(() => loadArticles(dir), ArticleError);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("validateMeta refuses a folder name with path characters", () => {
  assert.throws(() => validateMeta(validMeta(), fixtures, "../test-article"), ArticleError);
});

/* ---------- pages, sitemap and index ---------- */

test("each language page has its own canonical and reciprocal hreflang links", () => {
  const [a] = loadArticles(fixtures);
  const hrefs = { nb: "https://tobolovska.no/articles/test-article/", uk: "https://tobolovska.no/articles/test-article/uk/", en: "https://tobolovska.no/articles/test-article/en/" };
  for (const lang of ["nb", "uk", "en"]) {
    const html = renderPage(a, lang);
    assert.match(html, new RegExp(`<html lang="${lang}">`));
    assert.match(html, new RegExp(`<link rel="canonical" href="${hrefs[lang]}" />`));
    for (const [l, href] of Object.entries(hrefs)) {
      assert.match(html, new RegExp(`<link rel="alternate" hreflang="${l}" href="${href}" />`));
    }
    assert.match(html, /<link rel="alternate" hreflang="x-default" href="https:\/\/tobolovska\.no\/articles\/test-article\/" \/>/);
    assert.match(html, /<meta property="og:image" content="https:\/\/tobolovska\.no\/articles\/test-article\/og\.jpg" \/>/);
    assert.match(html, /<meta property="og:type" content="article" \/>/);
    assert.match(html, /<time datetime="2026-01-10">/);
    assert.match(html, /<time datetime="2026-01-12">/);
    assert.match(html, /<img class="article__cover" src="\/articles\/test-article\/cover\.webp"/);
    // The title's quotes and ampersand are escaped in both the title tag and the heading
    assert.match(html, new RegExp(`<title>Test title ${lang} &amp; &quot;quotes&quot; \\| Yevheniia Tobolovska</title>`));
    // No inline scripts: the only script is the module file from this site
    assert.deepEqual(html.match(/<script[^>]*>/g), ['<script type="module" src="/src/article.js">']);
  }
});

test("sitemap uses the article's change date, not the build time", () => {
  const [a] = loadArticles(fixtures);
  const xml = renderSitemap([a]);
  assert.equal((xml.match(/<lastmod>2026-01-12<\/lastmod>/g) || []).length, 3);
  assert.ok(!xml.includes(new Date().toISOString().slice(0, 10)) || new Date().toISOString().startsWith("2026-01-12"));
  assert.match(xml, /<loc>https:\/\/tobolovska\.no\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/tobolovska\.no\/articles\/test-article\/uk\/<\/loc>/);
  assert.equal((xml.match(/hreflang="x-default"/g) || []).length, 3);
});

test("sitemap with no articles lists only the home page", () => {
  assert.equal((renderSitemap([]).match(/<loc>/g) || []).length, 1);
});

test("index for the home page has paths per language", () => {
  const [entry] = articleIndex(loadArticles(fixtures));
  assert.deepEqual(entry.paths, { nb: articlePath("test-article", "nb"), uk: "/articles/test-article/uk/", en: "/articles/test-article/en/" });
  assert.equal(entry.cover, "/articles/test-article/cover.webp");
});

/* ---------- production content and headers ---------- */

test("the real articles in content/articles are all valid", () => {
  const root = fileURLToPath(new URL("../../content/articles", import.meta.url));
  const articles = loadArticles(root);
  assert.ok(articles.length >= 1);
  // Test fixtures never reach production content
  assert.ok(!articles.some((a) => a.id === "test-article"));
});

test("vercel.json applies the strict headers to every path, articles included", () => {
  const cfg = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
  assert.equal(cfg.headers.length, 1);
  assert.equal(cfg.headers[0].source, "/(.*)");
  const h = Object.fromEntries(cfg.headers[0].headers.map((x) => [x.key, x.value]));
  assert.match(h["Content-Security-Policy"], /default-src 'self'; script-src 'self';/);
  assert.doesNotMatch(h["Content-Security-Policy"], /unsafe-inline|unsafe-eval|https?:/);
  for (const key of ["Strict-Transport-Security", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy"]) {
    assert.ok(h[key], key);
  }
});
