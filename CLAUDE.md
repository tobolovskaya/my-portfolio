# CLAUDE.md – working in my-portfolio

Public repository, live at tobolovska.no (Vercel). Treat everything you write here as published.

## Architecture
- React 19 + Vite, plain CSS in `src/styles.css` (design tokens in `:root`). No UI framework, no router.
- `src/App.jsx`: all sections. `src/data.js`: all text and project data for `nb` (default), `uk`, `en`.
- `api/contributions.js`: Vercel function. Calls GitHub GraphQL with `GITHUB_TOKEN` (server env only), fixed login, 6 h edge cache. Falls back to the PR list in the UI.
- `vercel.json`: CSP and security headers. `vite.config.js`: dev-only `/api` proxy to the live site.
- Images live in `src/assets/` as WebP and are imported, so Vite hashes them.

## Always
- Change text in all three languages in `src/data.js`. Never mix languages in one view.
- Keep the site same-origin: no CDNs, external fonts or scripts, iframes or trackers.
- Do not loosen the CSP (new hosts, `unsafe-inline`, `unsafe-eval`) without the owner's approval.
- External links use the `Ext` component (`target="_blank" rel="noopener noreferrer"`).
- Render content as React children. No `dangerouslySetInnerHTML` with data from `src/data.js` or the API.
- Images: WebP, explicit `width`/`height`, `loading="lazy"` below the hero, `alt=""` when decorative.
- Keep accessibility: semantic HTML, visible focus, contrast of at least 4.5:1, keyboard use, `prefers-reduced-motion`.
- Keep the README "Security & privacy" section true when behaviour changes.
- Work on a feature branch and finish with a short summary for the owner.

## Never
- Commit, push, merge, deploy or run `vercel`. The owner applies patches and opens pull requests.
- Read, print or log `GITHUB_TOKEN`, `.env*` or Vercel project settings.
- Expose the token to the client bundle (no `VITE_` variables for secrets).
- Let the API take a login, query or URL from the request.
- Add npm packages, build tools or external services without approval. This also applies to test tools.
- Invent facts. Projects, certifications, numbers and language levels must already be in `src/data.js` or be confirmed by the owner.
- Add personal data beyond what the site already shows.

## Verification
Run before proposing a change and report the real result:
- `npm run build` must pass with no new warnings.
- `npm audit --audit-level=high`: report findings. Do not run `npm audit fix` without approval.
- `gitleaks detect --no-banner` if it is installed. Otherwise say it was not run.
- `npm run test:e2e`: Playwright, Chromium, widths 360/768/1440. Run `npx playwright install chromium` once first.
  - Tests use only synthetic data: `/api` is mocked in `tests/e2e/fixtures.js`, requests outside localhost fail.
  - When you change text in `src/data.js`, update the expected strings in `tests/e2e/site.spec.js`.
  - Never weaken or skip a test to make it pass. There is no lint script; never claim it ran.
- For visual changes, also look at `npm run preview` at 360, 768 and 1440 px. The e2e tests have no screenshot comparison.
