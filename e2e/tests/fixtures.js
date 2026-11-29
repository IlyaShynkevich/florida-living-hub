// Shared test setup:
//  - blocks every request that leaves localhost (Google Fonts etc.), so the
//    tests never depend on the internet
//  - collects console errors and page crashes; each test fails if any appear
const base = require("@playwright/test");

const test = base.test.extend({
  consoleErrors: [
    async ({ page }, use) => {
      const errors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
      await use(errors);
    },
    { auto: true },
  ],
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.fulfill({ status: 204, body: "" }));
    await use(page);
  },
});

// Fails a test that logged console errors, unless it opted out with
// test.info().annotations.push({ type: "allow-console-errors" }).
test.afterEach(async ({ consoleErrors }, info) => {
  if (info.annotations.some((a) => a.type === "allow-console-errors")) return;
  base.expect(consoleErrors, "console errors on the page").toEqual([]);
});

module.exports = { test, expect: base.expect };
