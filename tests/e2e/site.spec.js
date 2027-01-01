import { readFileSync } from "node:fs";
import { test, expect, noHorizontalScroll } from "./fixtures.js";
import { links } from "./links.js";

// Expected text per language, copied from src/data.js. All API data is synthetic.
const LANGS = {
  nb: { total: /^1[\u00A0\u202F ]234$/, h1: "IT-drift. Sikkerhet. AI.", nav: ["Arbeid", "AI-sikkerhet", "Artikler", "Lab", "Prosjekter", "Om meg", "Kontakt"], contact: "La oss snakke", heading: "bidrag siste 12 måneder", latest: "Siste endringer" },
  uk: { total: /^1[\u00A0\u202F ]234$/, h1: "IT-інфраструктура. Безпека. AI.", nav: ["Робота", "Безпека AI", "Статті", "Лабораторні", "Проєкти", "Про мене", "Контакти"], contact: "Давайте поговоримо", heading: "внесків за останні 12 місяців", latest: "Останні зміни" },
  en: { total: /^1,234$/, h1: "IT Operations. Security. AI.", nav: ["Work", "AI security", "Articles", "Labs", "Projects", "About", "Contact"], contact: "Let’s talk", heading: "contributions in the last 12 months", latest: "Latest changes" },
};

for (const [code, t] of Object.entries(LANGS)) {
  test(`renders in ${code} without horizontal scroll`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.h1);
    await expect(page.locator(".top nav a")).toHaveText(t.nav);
    await expect(page.locator("#contact-title")).toHaveText(t.contact);
    await noHorizontalScroll(page);
    // Scroll through the page so lazy sections render, then check again
    await page.locator(".foot").scrollIntoViewIfNeeded();
    await noHorizontalScroll(page);
  });
}

test("language switch updates the page and is remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "nb");
  await page.getByRole("button", { name: "УКР" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "uk");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(LANGS.uk.h1);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "uk");
  await page.getByRole("button", { name: "EN" }).click();
  await expect(page.locator(".top nav a")).toHaveText(LANGS.en.nav);
  await expect(page.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
});

test("navigation links scroll to their sections", async ({ page }) => {
  await page.goto("/?lang=nb");
  for (const id of ["work", "ai-security", "articles", "labs", "projects", "about", "contact"]) {
    await page.locator(`.top nav a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

test("narrow screens: every menu link is reachable with the keyboard and scrolls into view", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard test on tablet and desktop, at phone width");
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/?lang=uk");
  const nav = page.locator(".top nav");
  const navLinks = nav.locator("a");
  const count = await navLinks.count();
  expect(count).toBe(7);
  // The menu is wider than the screen, so it scrolls sideways
  expect(await nav.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await navLinks.first().focus();
  for (let i = 0; i < count; i++) {
    if (i > 0) await page.keyboard.press("Tab");
    await expect(navLinks.nth(i)).toBeFocused();
    const inside = await navLinks.nth(i).evaluate((a) => {
      const r = a.getBoundingClientRect();
      const n = a.parentElement.getBoundingClientRect();
      return r.left >= n.left - 1 && r.right <= n.right + 1;
    });
    expect(inside, `menu link ${i + 1} is scrolled into view when focused`).toBe(true);
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contact$/);
  await noHorizontalScroll(page);
});

test("touch screens: every menu link can be tapped", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "touch test on phone and tablet");
  await page.goto("/?lang=nb");
  await expect(page.locator(".top nav")).toHaveAttribute("aria-label", "Seksjoner");
  for (const id of ["work", "ai-security", "articles", "labs", "projects", "about", "contact"]) {
    await page.locator(`.top nav a[href="#${id}"]`).tap();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
  }
});

test("skip link is the first focusable element", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard test on tablet and desktop");
  await page.goto("/?lang=nb");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await expect(page.locator(".skip")).toHaveAttribute("href", "#main");
});

test("every internal link points to an existing element", async ({ page }) => {
  await page.goto("/?lang=nb");
  const hrefs = await page.locator('a[href^="#"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  expect(hrefs.length).toBeGreaterThan(3);
  for (const href of hrefs) await expect(page.locator(href), href).toHaveCount(1);
});

test("external links open safely in a new tab", async ({ page }) => {
  await page.goto("/?lang=nb");
  const ext = page.locator('a[href^="http"]');
  expect(await ext.count()).toBeGreaterThan(0);
  for (const a of await ext.all()) {
    await expect(a).toHaveAttribute("target", "_blank");
    await expect(a).toHaveAttribute("rel", /noopener/);
    await expect(a).toHaveAttribute("rel", /noreferrer/);
  }
});

test("contact section links to LinkedIn, GitHub, YouTube and X", async ({ page }) => {
  await page.goto("/?lang=nb");
  const contact = page.locator("#contact");
  await contact.scrollIntoViewIfNeeded();
  for (const href of [links.linkedin, links.github, links.youtube, links.x]) {
    await expect(contact.locator(`a[href="${href}"]`), href).toBeVisible();
  }
});

test("hero links to GitHub, LinkedIn, YouTube and X", async ({ page }) => {
  await page.goto("/?lang=nb");
  const hero = page.locator(".hero__links");
  for (const href of [links.github, links.linkedin, links.youtube, links.x]) {
    await expect(hero.locator(`a[href="${href}"]`), href).toBeVisible();
  }
});

// Titles per language, copied from src/data.js
const TITLES = {
  nb: "Yevheniia Tobolovska | IT-drift, cybersikkerhet og AI",
  uk: "Євгенія Тоболовська | IT-експлуатація, кібербезпека та AI",
  en: "Yevheniia Tobolovska | IT Operations, Cybersecurity & AI",
};

for (const [code, title] of Object.entries(TITLES)) {
  test(`page title and description follow the language (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    await expect(page).toHaveTitle(title);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description.length).toBeGreaterThan(80);
    expect(description.length).toBeLessThan(170);
  });
}

test("static head has canonical, Open Graph and Twitter metadata with absolute URLs", async ({ page }) => {
  // Social crawlers read the HTML as served, without running JavaScript
  const res = await page.request.get("/");
  const html = await res.text();
  expect(html).toContain('<link rel="canonical" href="https://tobolovska.no/" />');
  expect(html).toContain('<meta property="og:url" content="https://tobolovska.no/" />');
  expect(html).toContain('<meta property="og:image" content="https://tobolovska.no/og-image.jpg" />');
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(html).toContain('<meta name="twitter:image" content="https://tobolovska.no/og-image.jpg" />');
  expect(html).toContain(`<title>${TITLES.nb}</title>`);
});

test("share image, robots.txt and sitemap are served", async ({ page }) => {
  const img = await page.request.get("/og-image.jpg");
  expect(img.ok()).toBe(true);
  expect(img.headers()["content-type"]).toContain("image/jpeg");
  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://tobolovska.no/sitemap.xml");
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>https://tobolovska.no/</loc>");
});

test.describe("GitHub panel", () => {
  for (const [code, t] of Object.entries(LANGS)) {
    test(`shows the mocked calendar in ${code}`, async ({ page }) => {
      await page.goto(`/?lang=${code}`);
      const panel = page.locator(".gh.activity");
      await panel.scrollIntoViewIfNeeded();
      await expect(panel).toHaveAttribute("aria-busy", "false");
      await expect(panel.locator(".gh__title")).toContainText(t.heading);
      // Number format per language: space-separated in nb and uk, comma in en
      await expect(panel.locator(".gh__title strong")).toHaveText(t.total);
      await expect(panel.locator(".activity__grid rect")).toHaveCount(53 * 7);
      await noHorizontalScroll(page);
    });
  }

  test.describe("when the API fails", () => {
    test.use({ api: "fail" });
    test("falls back to the latest changes", async ({ page }) => {
      await page.goto("/?lang=nb");
      await expect(page.locator("#latest-title")).toHaveText(LANGS.nb.latest);
      await expect(page.locator(".gh ol li")).toHaveCount(3);
      // Newest change first
      await expect(page.locator(".gh ol li").first()).toContainText("#32");
    });
  });
});

// AWS case: expected text per language, copied from src/data.js
const CASE = {
  nb: { title: "seksten pull requests", mocked: "mockede providere", tls: "uten TLS (--insecure)", tested: "Testet:" },
  uk: { title: "шістнадцять pull request-ів", mocked: "mock-провайдерами", tls: "без TLS (--insecure)", tested: "Перевірено:" },
  en: { title: "sixteen pull requests", mocked: "mocked providers", tls: "without TLS (--insecure)", tested: "Tested:" },
};

for (const [code, c] of Object.entries(CASE)) {
  test(`AWS case lists 16 pull requests and states its limits (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    const work = page.locator("#work");
    await work.scrollIntoViewIfNeeded();
    await expect(page.locator("#work-title")).toContainText(c.title);
    await expect(work.locator(".night__head")).toContainText(c.mocked);
    await expect(work.locator(".night__foot")).toContainText(c.tls);
    await expect(work.locator('[role="tab"]')).toHaveCount(16);
    await expect(work.locator(".facts dd").nth(1)).toHaveText("16");
    for (const pr of [31, 32]) {
      await work.locator(`#tab-${pr}`).click();
      await expect(work.locator(`#tab-${pr}`)).toHaveAttribute("aria-selected", "true");
      await expect(work.locator(".viewer__commit")).toContainText("security(");
      await expect(work.locator(".viewer__notes")).toContainText(c.tested);
      await expect(work.locator(".diff__line--add").first()).toBeVisible();
    }
    await noHorizontalScroll(page);
  });
}

test("older changes without a test note show only the reason", async ({ page }) => {
  await page.goto("/?lang=nb");
  const work = page.locator("#work");
  await work.locator("#tab-10").click();
  await expect(work.locator(".viewer__notes p")).toHaveCount(1);
});

// Own portfolio security case: expected text per language, copied from src/data.js
const OWN = {
  nb: { title: "Sikkerhet i min egen portefølje", why: "Hvorfor grønn CI ikke er nok" },
  uk: { title: "Безпека мого власного портфоліо", why: "Чому зеленого CI недостатньо" },
  en: { title: "Securing my own portfolio", why: "Why green CI is not enough" },
};

for (const [code, o] of Object.entries(OWN)) {
  test(`own security case links the real PRs (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    const sec = page.locator("#own-security");
    await sec.scrollIntoViewIfNeeded();
    await expect(page.locator("#own-title")).toHaveText(o.title);
    const cards = sec.locator(".own-grid > li");
    await expect(cards).toHaveCount(4);
    for (const pr of [30, 35, 36, 37]) {
      await expect(sec.locator(`a[href="https://github.com/tobolovskaya/my-portfolio/pull/${pr}"]`)).toHaveCount(1);
    }
    await expect(sec.locator(".callout h3")).toHaveText(o.why);
    await expect(sec.locator(".callout li")).toHaveCount(3);
    await noHorizontalScroll(page);
  });
}

test("CI excerpt on the page matches .github/workflows/ci.yml line by line", async ({ page }) => {
  const source = readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8").split("\n");
  await page.goto("/?lang=nb");
  const lines = await page.locator("#own-security .excerpt .diff__line").allTextContents();
  expect(lines.length).toBeGreaterThan(5);
  for (const line of lines) {
    if (line === "…") continue;
    expect(source, `not in ci.yml: ${line}`).toContain(line);
  }
});

// AI & Agent Security: expected text per language, copied from src/data.js
const AI = {
  nb: { tests: "Tester bestått", foot: "syntetiske data" },
  uk: { tests: "Тестів пройдено", foot: "синтетичних даних" },
  en: { tests: "Tests passed", foot: "synthetic data" },
};

for (const [code, a] of Object.entries(AI)) {
  test(`AI security section shows the five themes (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    const sec = page.locator("#ai-security");
    await sec.scrollIntoViewIfNeeded();
    await expect(page.locator("#ai-title")).toHaveText("AI & Agent Security");
    await expect(sec.locator(".ai-grid > li .origin")).toHaveText([
      "Prompt Injection", "Least Privilege", "Human-in-the-loop", "Supply Chain Security", "Secure AI Automation",
    ]);
    await expect(sec.locator(".facts dt").first()).toHaveText(a.tests);
    await expect(sec.locator(".facts dd").first()).toHaveText("30");
    await expect(sec.locator(".night__foot")).toContainText(a.foot);
    await expect(sec.locator('a[href="https://github.com/tobolovskaya/secure-youtube-agent"]')).toHaveCount(1);
    // The 3D icon is decorative and loads from this site
    const icon = sec.locator(".ai-head img");
    await expect(icon).toHaveAttribute("alt", "");
    await expect.poll(() => icon.evaluate((img) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
    await noHorizontalScroll(page);
  });
}

test("the three competence cards stay unchanged", async ({ page }) => {
  await page.goto("/?lang=nb");
  await expect(page.locator(".tracks > li")).toHaveCount(3);
});

// Articles & Videos: expected text per language, copied from src/data.js
const MEDIA = {
  nb: { title: "Artikler og videoer", watch: "Se på YouTube", channel: "Alle videoer på root@YT" },
  uk: { title: "Статті та відео", watch: "Дивитися на YouTube", channel: "Усі відео на root@YT" },
  en: { title: "Articles & Videos", watch: "Watch on YouTube", channel: "All videos on root@YT" },
};
const VIDEO_IDS = ["NR2hw9mo1VE", "-PXC3RkynLU", "-sMYmzz3QzI"];

for (const [code, m] of Object.entries(MEDIA)) {
  test(`videos section links the three published videos (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    const sec = page.locator("#articles");
    await sec.scrollIntoViewIfNeeded();
    await expect(page.locator("#media-title")).toHaveText(m.title);
    await expect(sec.locator(".media-card--video")).toHaveCount(3);
    for (const id of VIDEO_IDS) {
      const a = sec.locator(`a[href="https://www.youtube.com/watch?v=${id}"]`);
      await expect(a).toHaveCount(1);
      await expect(a).toContainText(m.watch);
    }
    await expect(sec.locator(`a[href="${links.youtube}"]`)).toContainText(m.channel);
    // Thumbnails are local files, never an embedded player
    await expect(sec.locator("iframe")).toHaveCount(0);
    for (const img of await sec.locator(".media-card img").all()) {
      await img.scrollIntoViewIfNeeded();
      expect(new URL(await img.evaluate((el) => el.currentSrc || el.src)).origin).toBe(new URL(page.url()).origin);
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    }
    await noHorizontalScroll(page);
  });
}

// About me: expected text per language, copied from src/data.js
const ABOUT = {
  nb: { title: "Om meg og verktøykasse", edu: "Master i Computer Science", groups: ["Praktisk arbeidserfaring", "Egne prosjekter og laber", "Lærer nå"], note: "SC-200 og CCNA er under forberedelse" },
  uk: { title: "Про мене та інструменти", edu: "Магістр Computer Science", groups: ["Практичний досвід роботи", "Власні проєкти й лаби", "Вивчаю зараз"], note: "До SC-200 і CCNA я зараз готуюся" },
  en: { title: "About me & toolbox", edu: "Master’s in Computer Science", groups: ["Hands-on work experience", "Own projects and labs", "Learning now"], note: "I am preparing for SC-200 and CCNA" },
};

for (const [code, a] of Object.entries(ABOUT)) {
  test(`about section separates work, projects and learning (${code})`, async ({ page }) => {
    await page.goto(`/?lang=${code}`);
    const sec = page.locator("#about");
    await sec.scrollIntoViewIfNeeded();
    await expect(page.locator("#about-title")).toHaveText(a.title);
    await expect(sec.locator(".about-edu")).toContainText(a.edu);
    await expect(sec.locator(".about-col h3")).toHaveText(a.groups);
    // SC-200 and CCNA appear only under "learning", never as completed
    const learning = sec.locator(".about-col--learning");
    await expect(learning).toContainText("SC-200");
    await expect(learning).toContainText("CCNA");
    await expect(learning.locator(".about-note")).toContainText(a.note);
    for (const col of ["work", "projects"]) {
      await expect(sec.locator(`.about-col--${col}`)).not.toContainText("SC-200");
      await expect(sec.locator(`.about-col--${col}`)).not.toContainText("CCNA");
    }
    // Language levels as stated by the owner
    await expect(sec.locator(".about-langs li")).toHaveCount(3);
    await expect(sec.locator(".about-langs li").first()).toContainText("B2");
    // Python is shown with documented lab use; Power BI and SQL stay under learning
    await expect(sec.locator(".about-col--projects")).toContainText("crypto-config-hardening");
    await expect(learning).toContainText("Power BI");
    await noHorizontalScroll(page);
  });
}

test("navigation follows the order of the sections on the page", async ({ page }) => {
  await page.goto("/?lang=nb");
  const targets = await page.locator(".top nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  const tops = await page.evaluate((ids) => ids.map((id) => document.querySelector(id).getBoundingClientRect().top + window.scrollY), targets);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test("labs show only real projects, no placeholder card", async ({ page }) => {
  await page.goto("/?lang=nb");
  const labs = page.locator("#labs");
  await labs.scrollIntoViewIfNeeded();
  await expect(labs.locator(".lab-card--next")).toHaveCount(0);
  await expect(labs).not.toContainText("Neste stopp");
  // Every lab card links to a repository
  for (const card of await labs.locator(".lab-card").all()) {
    await expect(card.locator('a[href^="https://github.com/tobolovskaya/"]')).toHaveCount(1);
  }
});

test("fonts load, including Ukrainian letters", async ({ page }) => {
  await page.goto("/?lang=uk");
  await page.evaluate(() => document.fonts.ready);
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toContainText("і");
  const result = await page.evaluate(async () => {
    const sample = "Привіт ґ є ї і";
    await document.fonts.load(`700 32px "Onest Variable"`, sample);
    await document.fonts.load(`700 32px "Schibsted Grotesk Variable"`, "Security");
    const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
    return {
      onest: loaded.some((f) => f.includes("Onest")),
      schibsted: loaded.some((f) => f.includes("Schibsted")),
      family: getComputedStyle(document.querySelector("h1")).fontFamily,
    };
  });
  expect(result.onest, "Onest (Cyrillic) loaded").toBe(true);
  expect(result.schibsted, "Schibsted Grotesk loaded").toBe(true);
  expect(result.family).toContain("Schibsted Grotesk Variable");
});
