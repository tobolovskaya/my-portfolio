// Article pages: direct URLs, metadata, language switch, navigation and the card on the home page.
// Expected text is copied from content/articles/green-ci-secure-code/.
import { test, expect, noHorizontalScroll } from "./fixtures.js";

const ID = "green-ci-secure-code";
const SITE = "https://tobolovska.no";
const PATHS = { nb: `/articles/${ID}/`, uk: `/articles/${ID}/uk/`, en: `/articles/${ID}/en/` };
const ARTICLE = {
  nb: { title: "Grønn CI betyr ikke sikker kode", date: "1. januar 2027", kind: "Artikkel", read: "Les artikkelen", argo: "--insecure", mocked: "mockede providere" },
  uk: { title: "Зелений CI не означає безпечний код", date: "1 січня 2027 р.", kind: "Стаття", read: "Читати статтю", argo: "--insecure", mocked: "mock-провайдерами" },
  en: { title: "Green CI Does Not Mean Secure Code", date: "1 January 2027", kind: "Article", read: "Read the article", argo: "--insecure", mocked: "mocked providers" },
};
const SOURCES = [
  "https://github.com/tobolovskaya/my-portfolio/actions/runs/53161010002",
  "https://github.com/tobolovskaya/my-portfolio/pull/36",
  "https://github.com/tobolovskaya/my-portfolio/pull/37",
  "https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/31",
  "https://github.com/tobolovskaya/aws-eks-terraform-platform/pull/32",
  "https://github.com/tobolovskaya/aws-eks-terraform-platform/actions/runs/52956861040",
  "https://github.com/tobolovskaya/secure-youtube-agent/actions/runs/52398849820",
];

for (const [lang, a] of Object.entries(ARTICLE)) {
  test(`article opens directly and after reload (${lang})`, async ({ page }) => {
    const res = await page.goto(PATHS[lang]);
    expect(res.status()).toBe(200);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page).toHaveTitle(`${a.title} | Yevheniia Tobolovska`);
    await expect(page.locator("h1")).toHaveText(a.title);
    await expect(page.locator(".article__kicker")).toContainText(a.kind);
    await expect(page.locator(".article__kicker")).toContainText("DevSecOps");
    await expect(page.locator(".article__meta time")).toHaveText(a.date);
    await expect(page.locator(".article__meta")).toContainText("Yevheniia Tobolovska");
    // The documented limits stay in the text
    await expect(page.locator(".article__body")).toContainText(a.argo);
    await expect(page.locator(".article__body")).toContainText(a.mocked);
    // Every source link, opened safely in a new tab
    for (const href of SOURCES) {
      const link = page.locator(`.article__body a[href="${href}"]`);
      await expect(link, href).toHaveCount(1);
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    await noHorizontalScroll(page);
  });

  test(`article head has canonical, hreflang and share metadata (${lang})`, async ({ page }) => {
    // Crawlers read the HTML as served, without JavaScript
    const html = await (await page.request.get(PATHS[lang])).text();
    expect(html).toContain(`<link rel="canonical" href="${SITE}${PATHS[lang]}" />`);
    for (const [l, p] of Object.entries(PATHS)) {
      expect(html).toContain(`<link rel="alternate" hreflang="${l}" href="${SITE}${p}" />`);
    }
    expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE}${PATHS.nb}" />`);
    expect(html).toContain(`<meta property="og:url" content="${SITE}${PATHS[lang]}" />`);
    expect(html).toContain(`<meta property="og:type" content="article" />`);
    expect(html).toContain(`<meta property="og:image" content="${SITE}/articles/${ID}/og.jpg" />`);
    expect(html).toContain(`<meta name="twitter:image" content="${SITE}/articles/${ID}/og.jpg" />`);
    expect(html).toContain(`<meta property="article:published_time" content="2027-01-01" />`);
    expect(html).toMatch(/<meta name="description" content="[^"]{50,170}" \/>/);
    // The text itself is in the HTML, not only after JavaScript runs
    expect(html).toContain(`<h1>${a.title}</h1>`);
    // No inline scripts
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
  });
}

test("article images come from this site: WebP on the page, JPEG for sharing", async ({ page }) => {
  await page.goto(PATHS.nb);
  const cover = page.locator(".article__cover");
  await expect(cover).toHaveAttribute("src", `/articles/${ID}/cover.webp`);
  await expect.poll(() => cover.evaluate((img) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  expect((await page.request.get(`/articles/${ID}/cover.webp`)).headers()["content-type"]).toContain("image/webp");
  expect((await page.request.get(`/articles/${ID}/og.jpg`)).headers()["content-type"]).toContain("image/jpeg");
});

test("language switch moves between the three versions of the article", async ({ page }) => {
  await page.goto(PATHS.nb);
  const sw = page.locator(".lang");
  await expect(sw.locator('a[aria-current="page"]')).toHaveText("NO");
  await sw.locator("a", { hasText: "УКР" }).click();
  await expect(page).toHaveURL(new RegExp(`${PATHS.uk}$`));
  await expect(page.locator("h1")).toHaveText(ARTICLE.uk.title);
  await sw.locator("a", { hasText: "EN" }).click();
  await expect(page).toHaveURL(new RegExp(`${PATHS.en}$`));
  await expect(page.locator("h1")).toHaveText(ARTICLE.en.title);
  await sw.locator("a", { hasText: "NO" }).click();
  await expect(page).toHaveURL(new RegExp(`${PATHS.nb}$`));
});

for (const lang of ["nb", "uk", "en"]) {
  test(`article menu matches the home page menu and leads back (${lang})`, async ({ page }) => {
    await page.goto(`/?lang=${lang}`);
    const homeMenu = await page.locator(".top nav a").allTextContents();
    const homeLabel = await page.locator(".top nav").getAttribute("aria-label");
    await page.goto(PATHS[lang]);
    await expect(page.locator(".top nav a")).toHaveText(homeMenu);
    await expect(page.locator(".top nav")).toHaveAttribute("aria-label", homeLabel);
    await page.locator(".article__back a").click();
    await expect(page).toHaveURL(/#articles$/);
    await expect(page.locator("#articles")).toBeInViewport();
  });
}

for (const [lang, a] of Object.entries(ARTICLE)) {
  test(`home page shows the article card before the videos (${lang})`, async ({ page }) => {
    await page.goto(`/?lang=${lang}`);
    const sec = page.locator("#articles");
    await sec.scrollIntoViewIfNeeded();
    const first = sec.locator(".media-card").first();
    await expect(first).toHaveClass(/media-card--article/);
    await expect(first.locator(".media-card__kind")).toContainText(a.kind);
    await expect(first.locator("h3")).toHaveText(a.title);
    const link = first.locator(`a[href="${PATHS[lang]}"]`);
    await expect(link).toHaveText(a.read);
    // Internal link: same tab
    await expect(link).not.toHaveAttribute("target", "_blank");
    await expect(sec.locator(".media-card--video")).toHaveCount(3);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${PATHS[lang]}$`));
    await expect(page.locator("h1")).toHaveText(a.title);
  });
}

test("sitemap lists the article in three languages with its change date", async ({ page }) => {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  for (const p of Object.values(PATHS)) expect(xml).toContain(`<loc>${SITE}${p}</loc>`);
  expect(xml.match(/<lastmod>2027-01-01<\/lastmod>/g)).toHaveLength(3);
  // The synthetic test article from the unit tests is never published
  expect(xml).not.toContain("test-article");
  // (vite preview answers unknown paths with the home page, so check the content, not the status)
  expect(await (await page.request.get("/articles/test-article/")).text()).not.toContain('data-article="test-article"');
});
