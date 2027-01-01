# Portfolio · Yevheniia Tobolovska

Personal site of Yevheniia Tobolovska, [tobolovska.no](https://tobolovska.no): IT operations, cybersecurity, cloud & DevSecOps, AI & agent security and full-stack development.

## Page structure

One page, in this order (menu links in brackets):

1. Hero with portrait, GitHub, LinkedIn, YouTube and X
2. Three competence areas
3. AWS case: 16 pull requests with real diffs, risk, fix and how each was tested (Work, `#work`)
4. Securing my own portfolio: PR #30, #35, #36, #37, a verbatim CI excerpt and why green CI is not enough (`#own-security`)
5. AI & Agent Security: secure-youtube-agent, five themes tied to controls and tests (AI security, `#ai-security`)
6. Articles & Videos: three root@YT videos as plain links with local thumbnails (Articles, `#articles`)
7. Security labs (Labs, `#labs`)
8. Front-end projects (Projects, `#projects`)
9. GitHub activity
10. About me & toolbox: work, own projects and learning; languages (About, `#about`)
11. Contact (`#contact`)

Below 1120 px the menu moves to its own row and scrolls sideways; a focused link is scrolled fully into view.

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

`index.html` holds the title, description, canonical URL, Open Graph and Twitter card in Norwegian. Social networks read this static HTML without running JavaScript, so the language switch changes only the live page (title and description per language), not the preview. The share image is `public/og-image.jpg` (1200×630 JPEG), referenced by its absolute URL `https://tobolovska.no/og-image.jpg`. `public/robots.txt` and `public/sitemap.xml` list the single URL, and a `<noscript>` block gives a short text version.

## Checks

CI (`.github/workflows/ci.yml`) runs on every pull request, with actions pinned to commit SHAs and a read-only token:

| Job | What it checks |
|---|---|
| build + dependency audit | `npm ci --ignore-scripts`, `npm run build`, `npm audit --audit-level=high` |
| e2e (Chromium) | the Playwright tests in `tests/e2e` |
| gitleaks (full history) | secrets in the whole Git history, pinned and SHA-256-verified gitleaks, redacted output |

The end-to-end tests use synthetic data only: `/api/contributions` and the analytics script are mocked, and requests to other domains are blocked. They cover the three languages, navigation with mouse, keyboard and touch, links, horizontal scrolling, JavaScript errors, fonts, SEO metadata and that the CI excerpt on the page matches `ci.yml`.

Last local run (Node 26, 1 January 2027): build OK, `npm audit` 0 vulnerabilities, gitleaks no leaks, Playwright 123 passed and 3 skipped on purpose (keyboard tests do not run on the phone profile, the touch test does not run on desktop).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
npm run test:e2e # Playwright; first run: npx playwright install chromium
```

`npm run dev` does not run the `/api` function. Instead, `vite.config.js` forwards `/api` to the live site, so the activity card shows the same public numbers as tobolovska.no and no token is needed locally. The end-to-end tests (`npm run test:e2e`) mock `/api` with synthetic data.

## Content

All texts and project data live in `src/data.js`, per language. Code excerpts are copied verbatim from their repositories. Images are local WebP files in `src/assets/`.
