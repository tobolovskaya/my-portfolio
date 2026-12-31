# Portfolio · Yevheniia Tobolovska

Personal site: IT operations & security, front-end & mobile development, UX/UI.

## Stack

- React 19 + Vite
- Self-hosted fonts via Fontsource: Schibsted Grotesk, with Onest for Cyrillic
- Three languages: Norwegian (default), Ukrainian, English. `?lang=nb|uk|en` or the switcher
- Plain CSS, no UI framework, no animation library
- Deployed on Vercel

## Security & privacy

The site is static and the browser loads nothing from third-party domains: no external fonts, CDNs, ad or tracking scripts.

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

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

`npm run dev` does not run the `/api` function. Instead, `vite.config.js` forwards `/api` to the live site, so the activity card shows the same public numbers as tobolovska.no and no token is needed locally. The end-to-end tests (`npm run test:e2e`) mock `/api` with synthetic data.

## Content

All texts and project data live in `src/data.js`, per language.
