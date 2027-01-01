// Loads, validates and renders articles from content/articles/<id>/. No dependencies.
import { readFileSync, existsSync, statSync, readdirSync, lstatSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { ArticleError, escapeHtml, parseArticle } from "./markdown.mjs";

export const SITE = "https://tobolovska.no";
export const LANGS = ["nb", "uk", "en"];
export const AUTHOR = "Yevheniia Tobolovska";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(webp|jpg)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** URL path of an article in a language. Norwegian is the default and has no suffix. */
export const articlePath = (id, lang) => (lang === "nb" ? `/articles/${id}/` : `/articles/${id}/${lang}/`);

function validDate(s, field, id) {
  if (typeof s !== "string" || !DATE.test(s)) throw new ArticleError(`${id}: ${field} must be YYYY-MM-DD`);
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new ArticleError(`${id}: ${field} is not a real date: ${s}`);
  return s;
}

function perLang(value, field, id, { min = 1, max = 300 } = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ArticleError(`${id}: ${field} must have nb, uk and en`);
  const extra = Object.keys(value).filter((k) => !LANGS.includes(k));
  if (extra.length) throw new ArticleError(`${id}: ${field} has unknown languages: ${extra.join(", ")}`);
  for (const l of LANGS) {
    const v = value[l];
    if (typeof v !== "string" || v.trim().length < min || v.length > max) {
      throw new ArticleError(`${id}: ${field}.${l} must be text of ${min}–${max} characters`);
    }
    if (/[<>]/.test(v)) throw new ArticleError(`${id}: ${field}.${l} must not contain < or >`);
  }
  return value;
}

/** Asset file inside the article folder: plain name, right extension, a real file (no symlink). */
function assetFile(dir, name, ext, field, id) {
  if (typeof name !== "string" || !FILE.test(name) || !name.endsWith(`.${ext}`)) {
    throw new ArticleError(`${id}: ${field} must be a plain file name ending in .${ext}`);
  }
  const full = resolve(dir, name);
  if (!full.startsWith(resolve(dir) + sep)) throw new ArticleError(`${id}: ${field} leaves the article folder`);
  if (!existsSync(full) || !lstatSync(full).isFile()) throw new ArticleError(`${id}: ${field} not found: ${name}`);
  return name;
}

const KNOWN = ["id", "published", "updated", "category", "cover", "coverAlt", "ogImage", "description"];

export function validateMeta(meta, dir, folderName) {
  const id = folderName;
  if (!ID.test(folderName) || folderName.length > 80) throw new ArticleError(`invalid article folder name: ${JSON.stringify(folderName)}`);
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) throw new ArticleError(`${id}: meta.json must be an object`);
  const unknown = Object.keys(meta).filter((k) => !KNOWN.includes(k));
  if (unknown.length) throw new ArticleError(`${id}: unknown fields in meta.json: ${unknown.join(", ")}`);
  if (meta.id !== folderName) throw new ArticleError(`${id}: meta.id must equal the folder name`);
  const published = validDate(meta.published, "published", id);
  const updated = validDate(meta.updated, "updated", id);
  if (updated < published) throw new ArticleError(`${id}: updated is before published`);
  return {
    id,
    published,
    updated,
    category: perLang(meta.category, "category", id, { max: 40 }),
    description: perLang(meta.description, "description", id, { min: 50, max: 170 }),
    coverAlt: perLang(meta.coverAlt, "coverAlt", id, { max: 200 }),
    cover: assetFile(dir, meta.cover, "webp", "cover", id),
    ogImage: assetFile(dir, meta.ogImage, "jpg", "ogImage", id),
  };
}

/** Reads every article under root (content/articles). Folders starting with "_" are ignored. */
export function loadArticles(root) {
  if (!existsSync(root)) return [];
  const articles = [];
  for (const name of readdirSync(root).sort()) {
    if (name.startsWith("_") || name.startsWith(".")) continue;
    const dir = join(root, name);
    if (lstatSync(dir).isSymbolicLink() || !statSync(dir).isDirectory()) throw new ArticleError(`not a folder: ${name}`);
    let meta;
    try {
      meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
    } catch (e) {
      throw new ArticleError(`${name}: cannot read meta.json (${e.message})`);
    }
    const m = validateMeta(meta, dir, name);
    const text = {};
    for (const l of LANGS) {
      const file = join(dir, `${l}.md`);
      if (!existsSync(file) || !lstatSync(file).isFile()) throw new ArticleError(`${name}: ${l}.md is missing`);
      try {
        text[l] = parseArticle(readFileSync(file, "utf8"));
      } catch (e) {
        throw new ArticleError(`${name}/${l}.md: ${e.message}`);
      }
    }
    articles.push({ ...m, dir, text });
  }
  // Newest first
  return articles.sort((a, b) => (a.published < b.published ? 1 : a.published > b.published ? -1 : a.id.localeCompare(b.id)));
}

/* ---------- page template ---------- */

// Kept in step with src/data.js; an e2e test compares the menus.
const UI = {
  nb: {
    htmlLang: "nb", ogLocale: "nb_NO", dateLocale: "nb-NO", skip: "Hopp til innhold", langLabel: "Språk", navLabel: "Seksjoner",
    nav: [["work", "Arbeid"], ["ai-security", "AI-sikkerhet"], ["articles", "Artikler"], ["labs", "Lab"], ["projects", "Prosjekter"], ["about", "Om meg"], ["contact", "Kontakt"]],
    back: "Alle artikler og videoer", published: "Publisert", updated: "Oppdatert", by: "Av", kind: "Artikkel",
    foot: "React og Vite på Vercel. Strenge sikkerhetsheadere, ingen tredjepartsforespørsler, besøksstatistikk med Vercel Web Analytics.",
  },
  uk: {
    htmlLang: "uk", ogLocale: "uk_UA", dateLocale: "uk-UA", skip: "Перейти до змісту", langLabel: "Мова", navLabel: "Розділи",
    nav: [["work", "Робота"], ["ai-security", "Безпека AI"], ["articles", "Статті"], ["labs", "Лабораторні"], ["projects", "Проєкти"], ["about", "Про мене"], ["contact", "Контакти"]],
    back: "Усі статті та відео", published: "Опубліковано", updated: "Оновлено", by: "Автор", kind: "Стаття",
    foot: "React і Vite на Vercel. Суворі security headers, без сторонніх запитів, статистика відвідувань через Vercel Web Analytics.",
  },
  en: {
    htmlLang: "en", ogLocale: "en_GB", dateLocale: "en-GB", skip: "Skip to content", langLabel: "Language", navLabel: "Sections",
    nav: [["work", "Work"], ["ai-security", "AI security"], ["articles", "Articles"], ["labs", "Labs"], ["projects", "Projects"], ["about", "About"], ["contact", "Contact"]],
    back: "All articles and videos", published: "Published", updated: "Updated", by: "By", kind: "Article",
    foot: "React and Vite on Vercel. Strict security headers, no third-party requests, visitor statistics with Vercel Web Analytics.",
  },
};
const LANG_LABELS = { nb: "NO", uk: "УКР", en: "EN" };
const home = (lang) => (lang === "nb" ? "/" : `/?lang=${lang}`);

const formatDate = (iso, lang) =>
  new Intl.DateTimeFormat(UI[lang].dateLocale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export function renderPage(a, lang) {
  const t = UI[lang];
  const { title, subtitle, html } = a.text[lang];
  const url = SITE + articlePath(a.id, lang);
  const og = `${SITE}/articles/${a.id}/${a.ogImage}`;
  const e = escapeHtml;
  const alternates = LANGS.map((l) => `    <link rel="alternate" hreflang="${l === "nb" ? "nb" : l}" href="${SITE}${articlePath(a.id, l)}" />`)
    .concat(`    <link rel="alternate" hreflang="x-default" href="${SITE}${articlePath(a.id, "nb")}" />`)
    .join("\n");
  const others = LANGS.filter((l) => l !== lang)
    .map((l) => `    <meta property="og:locale:alternate" content="${UI[l].ogLocale}" />`)
    .join("\n");
  const switcher = LANGS.map((l) =>
    l === lang
      ? `<a href="${articlePath(a.id, l)}" lang="${l}" aria-current="page">${LANG_LABELS[l]}</a>`
      : `<a href="${articlePath(a.id, l)}" lang="${l}" hreflang="${l}">${LANG_LABELS[l]}</a>`
  ).join("");
  const nav = t.nav.map(([id, label]) => `<a href="${home(lang)}#${id}">${e(label)}</a>`).join("\n          ");
  const updatedLine = a.updated !== a.published
    ? ` · ${t.updated} <time datetime="${a.updated}">${formatDate(a.updated, lang)}</time>`
    : "";

  return `<!doctype html>
<html lang="${t.htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${e(title)} | Yevheniia Tobolovska</title>
    <meta name="description" content="${e(a.description[lang])}" />
    <meta name="author" content="${AUTHOR}" />
    <meta name="theme-color" content="#0b1120" />
    <link rel="canonical" href="${url}" />
${alternates}
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Yevheniia Tobolovska" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${e(title)}" />
    <meta property="og:description" content="${e(a.description[lang])}" />
    <meta property="og:locale" content="${t.ogLocale}" />
${others}
    <meta property="og:image" content="${og}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:alt" content="${e(a.coverAlt[lang])}" />
    <meta property="article:published_time" content="${a.published}" />
    <meta property="article:modified_time" content="${a.updated}" />
    <meta property="article:author" content="${AUTHOR}" />
    <meta property="article:section" content="${e(a.category[lang])}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@tobolovskaya" />
    <meta name="twitter:title" content="${e(title)}" />
    <meta name="twitter:description" content="${e(a.description[lang])}" />
    <meta name="twitter:image" content="${og}" />
    <link rel="icon" href="/favicon.png" type="image/png" sizes="64x64" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <script type="module" src="/src/article.js"></script>
  </head>
  <body>
    <a class="skip" href="#main">${e(t.skip)}</a>
    <header class="top">
      <a href="${home(lang)}" class="mark" aria-label="Yevheniia Tobolovska"><img src="/src/assets/logo.svg" alt="" width="120" height="60" /></a>
      <nav aria-label="${e(t.navLabel)}">
          ${nav}
      </nav>
      <div class="lang" role="group" aria-label="${e(t.langLabel)}">${switcher}</div>
    </header>
    <main id="main">
      <article class="article wrap" data-article="${a.id}">
        <p class="article__back"><a href="${home(lang)}#articles">← ${e(t.back)}</a></p>
        <header class="article__head">
          <p class="article__kicker"><span class="origin origin--own">${e(t.kind)}</span> <span class="article__cat">${e(a.category[lang])}</span></p>
          <h1>${e(title)}</h1>
${subtitle ? `          <p class="article__sub">${e(subtitle)}</p>\n` : ""}          <p class="article__meta">${t.published} <time datetime="${a.published}">${formatDate(a.published, lang)}</time>${updatedLine} · ${t.by} <span class="article__author">${AUTHOR}</span></p>
        </header>
        <img class="article__cover" src="/articles/${a.id}/${a.cover}" alt="${e(a.coverAlt[lang])}" width="1200" height="675" />
        <div class="article__body">
${html}
        </div>
      </article>
    </main>
    <footer class="foot">
      <div class="wrap foot__row">
        <span>© ${a.published.slice(0, 4)} Yevheniia Tobolovska</span>
        <span>${e(t.foot)}</span>
      </div>
    </footer>
  </body>
</html>
`;
}

/* ---------- sitemap and index for the home page ---------- */

export function renderSitemap(articles) {
  const urls = [`  <url>\n    <loc>${SITE}/</loc>\n  </url>`];
  for (const a of articles) {
    for (const l of LANGS) {
      const alts = LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x}" href="${SITE}${articlePath(a.id, x)}" />`)
        .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${articlePath(a.id, "nb")}" />`)
        .join("\n");
      // lastmod is the article's own change date from meta.json, never the build time
      urls.push(`  <url>\n    <loc>${SITE}${articlePath(a.id, l)}</loc>\n    <lastmod>${a.updated}</lastmod>\n${alts}\n  </url>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

/** Plain data the home page needs for its article cards. */
export function articleIndex(articles) {
  return articles.map((a) => ({
    id: a.id,
    published: a.published,
    updated: a.updated,
    category: a.category,
    cover: `/articles/${a.id}/${a.cover}`,
    coverAlt: a.coverAlt,
    paths: Object.fromEntries(LANGS.map((l) => [l, articlePath(a.id, l)])),
    title: Object.fromEntries(LANGS.map((l) => [l, a.text[l].title])),
    description: a.description,
  }));
}
