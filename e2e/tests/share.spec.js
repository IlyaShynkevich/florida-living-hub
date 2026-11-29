// Share a beach: share sheet or copy link, plus link previews for chat apps.
const { test, expect } = require("./fixtures");

test("Share copies the beach link when the browser has no share sheet", async ({ page, context, browserName }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    delete Navigator.prototype.share;
  });
  await page.goto("/beaches/lido-key");
  await expect(page).toHaveTitle("Lido Key Beach – Florida Living Hub");
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(new URL("/beaches/lido-key", page.url()).href);
  expect(browserName).toBe("chromium");
});

test("Share opens the phone share sheet with the beach link", async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = null;
    navigator.share = (data) => {
      window.__shared = data;
      return Promise.resolve();
    };
  });
  await page.goto("/beaches/siesta-key");
  await page.getByRole("button", { name: "Share" }).click();
  const shared = await page.evaluate(() => window.__shared);
  expect(shared.url).toMatch(/\/beaches\/siesta-key$/);
  expect(shared.title).toBe("Siesta Key Beach – Florida Living Hub");
});

test("a shared beach link carries its own preview (title and photo) for chat apps", async ({ request }) => {
  const res = await request.get("/beaches/siesta-key.html");
  expect(res.ok()).toBe(true);
  const html = await res.text();
  expect(html).toContain('<meta property="og:title" content="Siesta Key Beach – today\'s beach conditions" />');
  expect(html).toMatch(/<meta property="og:image" content="[^"]*\/images\/beaches\/siesta-key\.jpg" \/>/);
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');

  const home = await (await request.get("/")).text();
  expect(home).toContain('<meta property="og:image" content="');
});
