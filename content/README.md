# Articles

Each article is a folder in `content/articles/<id>/`. The folder name is the URL:
`/articles/<id>/` (Norwegian), `/articles/<id>/uk/` and `/articles/<id>/en/`.

| File | Content |
|---|---|
| `meta.json` | `id` (same as the folder), `published` and `updated` (YYYY-MM-DD; `updated` is the sitemap `lastmod`), `category`, `description` (50–170 characters), `coverAlt` (each with `nb`, `uk`, `en`), `cover` and `ogImage` (file names) |
| `nb.md`, `uk.md`, `en.md` | `# Title`, an optional `*Subtitle*` line, then the text |
| `cover.webp` | image on the page (1200 × 675) |
| `og.jpg` | share image for Open Graph and X (1200 × 630 or 1600 × 900) |

Markdown supports `##` and `###` headings, paragraphs, `-` lists, `**bold**`, `*italic*`, `` `code` `` and `[text](https://…)`.
Raw HTML, images in the text and links other than `https:`, `/path` and `#anchor` stop the build.

`npm run build` tests the article system, generates the pages and `public/sitemap.xml`, and then runs Vite.
