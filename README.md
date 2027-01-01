# Portfolio · Yevheniia Tobolovska

Personal site of Yevheniia Tobolovska, [tobolovska.no](https://tobolovska.no): IT operations, cybersecurity, cloud & DevSecOps, AI & agent security and full-stack development.

## Page structure

One page, in this order (menu links in brackets):

1. Hero with portrait, GitHub, LinkedIn, YouTube and X
2. Three competence areas
3. AWS case: 16 pull requests with real diffs, risk, fix and how each was tested (Work, `#work`)
4. Securing my own portfolio: PR #30, #35, #36, #37, a verbatim CI excerpt and why green CI is not enough (`#own-security`)
5. AI & Agent Security: secure-youtube-agent, five themes tied to controls and tests (AI security, `#ai-security`)
6. Articles & Videos: article cards (internal pages) first, then three root@YT videos as plain links with local thumbnails (Articles, `#articles`)
7. Security labs (Labs, `#labs`)
8. Front-end projects (Projects, `#projects`)
9. GitHub activity
10. About me & toolbox: work, own projects and learning; languages (About, `#about`)
11. Contact (`#contact`)

Below 1120 px the menu moves to its own row and scrolls sideways; a focused link is scrolled fully into view.

Each article also has its own static page per language: `/articles/<id>/` (Norwegian), `/articles/<id>/uk/` and `/articles/<id>/en/`. See [Articles](#articles) below.

## Stack

- React 19 + Vite
- Self-hosted fonts via Fontsource: Schibsted Grotesk, with Onest for Cyrillic
- Three languages: Norwegian (default), Ukrainian, English. `?lang=nb|uk|en` or the switcher
- Tests: Playwright (Chromium) end-to-end tests at 360, 768 and 1440 px
- Plain CSS, no UI framework, no animation library
- Deployed on Vercel

## Security & privacy

The site is static and the browser loads nothing from third-party domains: no external fonts, CDNs, ad or tracking scripts. Videos are plain links with local thumbnails, never embedded players.

**Visitor statistics:** the site uses Vercel Web Analytics (`@vercel/analytics`). The script and the page-view requests go to this site's own domain (`/_vercel/insights/…`), so there are no third-party requests and the CSP stays `'self'`. According to [Vercel's documentation](https://vercel.com/docs/analytics/privacy-policy), Web Analytics does not use cookies, identifies visitors by a hash of the request that resets every day, and reports aggregated data such as pages, referrers, country, browser and operating system. During `npm run dev` the package loads a debug script from `va.vercel-scripts.com`; the production build does not.

The GitHub activity card is the one exception on the server side: `api/contributions.js` (a Vercel function) asks the GitHub GraphQL API for the contribution calendar. The token lives only in the Vercel environment variable `GITHUB_TOKEN` (fine-grained, no repository access, read-only public data). The login is fixed in code, so the endpoint cannot be used to query other users, and responses are cached for 6 hours. If the API fails, the card falls back to the latest pull requests.

`vercel.json` sets strict response headers:

| Header | Purpose |
|---|---|
| `Content-Security-Policy` | Only same-origin scripts, styles, fonts and images; no framing, no plugins |
| `Strict-Transport-Security` | HTTPS only |
| `X-Content-Type-Options: nosniff` | Blocks MIME-type sniffing |
| `Referrer-Policy` | Sends only the origin to other sites |
| `Permissions-Policy` | Camera, microphone, location and payment APIs disabled |
| `Cross-Origin-Opener-Policy` | Isolates the browsing context |

## SEO and sharing

`index.html` holds the title, description, canonical URL, Open Graph and Twitter card in Norwegian. Social networks read this static HTML without running JavaScript, so the language switch changes only the live page (title and description per language), not the preview. The share image is `public/og-image.jpg` (1200×630 JPEG), referenced by its absolute URL `https://tobolovska.no/og-image.jpg`. `public/robots.txt` points to `sitemap.xml`, which the build generates with the home page and every article URL (with `lastmod` from the article's `updated` date and hreflang alternates), and a `<noscript>` block gives a short text version. Each article page has its own title, description, canonical, hreflang and share image.

## Checks

CI (`.github/workflows/ci.yml`) runs on every pull request, with actions pinned to commit SHAs and a read-only token:

| Job | What it checks |
|---|---|
| build + dependency audit | `npm ci --ignore-scripts`, `npm run build`, `npm audit --audit-level=high` |
| e2e (Chromium) | the Playwright tests in `tests/e2e` |
| gitleaks (full history) | secrets in the whole Git history, pinned and SHA-256-verified gitleaks, redacted output |

Before every build, `npm run build` runs the article unit tests (`node --test`, no dependencies): unsafe Markdown, links and metadata, canonical and hreflang, sitemap, and that `vercel.json` still applies the strict headers to every path.

The end-to-end tests use synthetic data only: `/api/contributions` and the analytics script are mocked, and requests to other domains are blocked. They cover the three languages, navigation with mouse, keyboard and touch, links, horizontal scrolling, JavaScript errors, fonts, SEO metadata, that the CI excerpt on the page matches `ci.yml`, and every article page: direct URLs and reload, canonical, hreflang, share metadata and the language switch.

Last local run (Node 26, 1 January 2027): build OK, article unit tests 62 passed, `npm audit` 0 vulnerabilities, gitleaks no leaks, Playwright 168 passed and 3 skipped on purpose (keyboard tests do not run on the phone profile, the touch test does not run on desktop).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
npm run test:e2e # Playwright; first run: npx playwright install chromium
```

`npm run dev` does not run the `/api` function. Instead, `vite.config.js` forwards `/api` to the live site, so the activity card shows the same public numbers as tobolovska.no and no token is needed locally. The end-to-end tests (`npm run test:e2e`) mock `/api` with synthetic data.

## Articles

Articles are plain files in the repository: no CMS, no database. `scripts/build-articles.mjs` turns them into static pages before `vite build`, with the same header, menu, language switch and styles as the home page. The format is described in [`content/README.md`](content/README.md).

### Add a new article

1. Create a folder `content/articles/<id>/`. The id is the URL, in lower case with hyphens, for example `why-ai-agents-need-boundaries`.
2. Add `nb.md`, `uk.md` and `en.md`. Line 1 is `# Title`, then an optional `*Subtitle*` line, then the text. Use `##`/`###` headings, paragraphs, `-` lists, bold, italic, `code` and `[text](https://…)` links. End with a list of sources.
3. Add `cover.webp` (1200 × 675, shown on the page) and `og.jpg` (share image for LinkedIn and X).
4. Add `meta.json`: copy it from an existing article and change `id`, `published`, `updated`, `category`, `description` (50–170 characters per language) and `coverAlt`.
5. Run `npm run build`. The build stops with a clear message if the text contains HTML or an unsafe link, or if `meta.json` is incomplete.
6. Run `npm run preview` and open `/articles/<id>/`, `/uk/` and `/en/`. Run `npm run test:e2e` if you changed code or tests.

### Publish

- Open a pull request. CI builds the site, runs all tests and gitleaks; merge when everything is green.
- Vercel deploys `main`. The article card appears first under Articles & Videos, and `sitemap.xml` lists the three URLs.
- Share the article URL in the post, with the LinkedIn (4:5, Norwegian) or X (16:9, English) graphic attached to the post itself.

### Update an article

- Edit the Markdown and set `updated` in `meta.json` to the date of the change. `updated` is the `lastmod` in the sitemap and is shown on the page; `published` never changes.
- Numbers in an article come from dated CI runs. Keep the link to the run next to each number, and update the text rather than the date when a number changes.

## Content

All texts and project data live in `src/data.js`, per language. Code excerpts are copied verbatim from their repositories. Images are local WebP files in `src/assets/`.
