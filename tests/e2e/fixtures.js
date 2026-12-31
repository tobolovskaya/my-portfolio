// Shared test setup: synthetic GitHub data, no network outside localhost,
// and a check that the page logged no JavaScript errors.
import { test as base, expect } from "@playwright/test";

// Synthetic contribution calendar (not real GitHub data): 53 weeks x 7 days, total 1234
export function fakeCalendar() {
  const start = new Date(Date.UTC(2025, 11, 28));
  const weeks = [];
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start.getTime() + (w * 7 + d) * 86_400_000);
      const level = (w * 7 + d) % 5;
      days.push([date.toISOString().slice(0, 10), level * 2, level]);
    }
    weeks.push(days);
  }
  return { total: 1234, weeks };
}

export const test = base.extend({
  // Set api: "fail" in a test to check the fallback list
  api: ["ok", { option: true }],

  page: async ({ page, api, baseURL }, use) => {
    const errors = [];
    const external = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

    const origin = new URL(baseURL).origin;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        external.push(url.href);
        return route.abort();
      }
      return route.fallback();
    });
    await page.route("**/api/contributions", (route) =>
      api === "ok"
        ? route.fulfill({ json: fakeCalendar() })
        : route.fulfill({ status: 500, json: { error: "Not configured" } })
    );
    // Vercel Web Analytics only exists on Vercel; answer locally with an empty script
    await page.route("**/_vercel/insights/**", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" })
    );

    await use(page);

    expect(external, "requests outside localhost").toEqual([]);
    // The fallback test answers /api with 500 on purpose; the browser logs exactly
    // that one failed request. Every other console error fails the test.
    const expected500 = /^Failed to load resource: the server responded with a status of 500/;
    const unexpected = errors.filter((e) => !(api === "fail" && expected500.test(e)));
    expect(unexpected, "JavaScript errors").toEqual([]);
  },
});

export { expect };

export async function noHorizontalScroll(page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, "horizontal scroll").toBeLessThanOrEqual(client);
}
