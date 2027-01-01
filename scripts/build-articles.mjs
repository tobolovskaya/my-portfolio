// Builds static article pages before `vite build`. No dependencies.
//
//   content/articles/<id>/{meta.json,nb.md,uk.md,en.md,cover.webp,og.jpg}
//     -> articles/<id>/index.html, articles/<id>/{uk,en}/index.html   (Vite builds these as pages)
//     -> public/articles/<id>/<cover>.webp and <og>.jpg                (copied as-is, stable URLs)
//     -> public/sitemap.xml and src/generated/articles.json
// All outputs are generated and git-ignored. Any invalid article stops the build.
import { mkdirSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGS, articleIndex, articlePath, loadArticles, renderPage, renderSitemap } from "./lib/articles.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = {
  pages: join(root, "articles"),
  assets: join(root, "public", "articles"),
  sitemap: join(root, "public", "sitemap.xml"),
  index: join(root, "src", "generated", "articles.json"),
};

const articles = loadArticles(join(root, "content", "articles"));

rmSync(out.pages, { recursive: true, force: true });
rmSync(out.assets, { recursive: true, force: true });

for (const a of articles) {
  for (const lang of LANGS) {
    const file = join(root, articlePath(a.id, lang), "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderPage(a, lang));
  }
  mkdirSync(join(out.assets, a.id), { recursive: true });
  for (const name of [a.cover, a.ogImage]) copyFileSync(join(a.dir, name), join(out.assets, a.id, name));
}

writeFileSync(out.sitemap, renderSitemap(articles));
mkdirSync(dirname(out.index), { recursive: true });
writeFileSync(out.index, JSON.stringify(articleIndex(articles), null, 2) + "\n");

console.log(`articles: ${articles.length} (${articles.length * LANGS.length} pages)`);
