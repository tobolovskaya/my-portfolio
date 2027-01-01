// A deliberately small Markdown subset for articles. No dependencies.
//
// Supported: "# " title (first line only), "## " and "### " headings, paragraphs,
// "- " lists, **bold**, *italic*, `code` and [text](url).
// Not supported, and rejected at build time: raw HTML of any kind, images,
// and links with any scheme other than https: (plus site-relative "/path" and "#anchor").

export class ArticleError extends Error {}

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

// Anything that looks like an HTML tag, comment, doctype or CDATA is refused,
// so the only HTML in a page is what this module writes itself.
const RAW_HTML = /<[a-z!?/]/i;

/** Returns the URL if it is safe to use in href, otherwise throws. */
export function safeHref(raw) {
  const url = String(raw);
  // No whitespace, control characters, invisible or direction-changing characters, quotes,
  // angle brackets or backslashes anywhere: they are how "java\tscript:", "https:\\evil"
  // and attribute breakouts are smuggled in.
  if (!url || /[\s\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff"'<>`\\]/.test(url)) {
    throw new ArticleError(`unsafe link: ${JSON.stringify(url)}`);
  }
  if (url.startsWith("#")) {
    if (!/^#[A-Za-z0-9_-]+$/.test(url)) throw new ArticleError(`unsafe anchor: ${url}`);
    return url;
  }
  if (url.startsWith("/")) {
    // Site-relative only; "//host" would be protocol-relative and leave the site.
    if (url.startsWith("//")) throw new ArticleError(`protocol-relative link: ${url}`);
    return url;
  }
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new ArticleError(`invalid link: ${url}`);
  }
  if (parsed.protocol !== "https:") throw new ArticleError(`link scheme not allowed (${parsed.protocol}): ${url}`);
  if (parsed.username || parsed.password) throw new ArticleError(`credentials in link: ${url}`);
  return url;
}

const isExternal = (href) => href.startsWith("https://") && !href.startsWith("https://tobolovska.no/");

/** Inline formatting. Text is escaped first; only markup written here becomes HTML. */
export function renderInline(text, line) {
  if (RAW_HTML.test(text)) throw new ArticleError(`raw HTML is not allowed (line ${line}): ${text}`);
  if (/!\[/.test(text)) throw new ArticleError(`images in Markdown are not allowed (line ${line})`);
  const parts = [];
  const LINK = /\[([^\]\n]+)\]\(([^)\n]*)\)/g;
  let last = 0;
  let m;
  while ((m = LINK.exec(text))) {
    parts.push(formatText(text.slice(last, m.index)));
    const href = safeHref(m[2]);
    const attrs = isExternal(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
    parts.push(`<a href="${escapeHtml(href)}"${attrs}>${formatText(m[1])}</a>`);
    last = LINK.lastIndex;
  }
  parts.push(formatText(text.slice(last)));
  const html = parts.join("");
  // A "[text](" left over means a link the pattern could not accept, e.g. one with a space in the URL.
  if (/\]\(/.test(html.replace(/<a [^>]*>/g, ""))) throw new ArticleError(`malformed link (line ${line}): ${text}`);
  return html;
}

function formatText(s) {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

/**
 * Parses an article. The first line must be "# Title"; an optional "*Subtitle*" line follows.
 * Returns { title, subtitle, html }.
 */
export function parseArticle(source) {
  const lines = String(source).replace(/\r\n?/g, "\n").split("\n");
  const titleMatch = /^# (.+)$/.exec(lines[0] ?? "");
  if (!titleMatch) throw new ArticleError('the first line must be "# Title"');
  const title = titleMatch[1].trim();
  if (RAW_HTML.test(title)) throw new ArticleError("raw HTML is not allowed in the title");
  let i = 1;
  while (i < lines.length && lines[i].trim() === "") i++;
  let subtitle = "";
  const sub = /^\*([^*].*[^*]|[^*])\*$/.exec(lines[i]?.trim() ?? "");
  if (sub) {
    subtitle = sub[1];
    if (RAW_HTML.test(subtitle)) throw new ArticleError("raw HTML is not allowed in the subtitle");
    i++;
  }

  const out = [];
  let para = [];
  let list = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${renderInline(para.map((p) => p.text).join(" "), para[0].n)}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list.length) out.push(`<ul>\n${list.map((li) => `<li>${renderInline(li.text, li.n)}</li>`).join("\n")}\n</ul>`);
    list = [];
  };

  for (; i < lines.length; i++) {
    const raw = lines[i];
    const n = i + 1;
    const text = raw.trim();
    if (text === "") {
      flushPara();
      flushList();
      continue;
    }
    if (RAW_HTML.test(text)) throw new ArticleError(`raw HTML is not allowed (line ${n}): ${text}`);
    let h;
    if ((h = /^(#{1,6}) (.+)$/.exec(text))) {
      flushPara();
      flushList();
      const level = h[1].length;
      if (level === 1) throw new ArticleError(`only the first line may be a "# " title (line ${n})`);
      if (level > 3) throw new ArticleError(`headings deeper than ### are not supported (line ${n})`);
      out.push(`<h${level}>${renderInline(h[2].trim(), n)}</h${level}>`);
    } else if (/^[-*] /.test(text)) {
      flushPara();
      list.push({ text: text.slice(2).trim(), n });
    } else {
      flushList();
      para.push({ text, n });
    }
  }
  flushPara();
  flushList();
  return { title, subtitle, html: out.join("\n") };
}
