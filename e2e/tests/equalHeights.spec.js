// Side-by-side boxes must end on one line at laptop width (1440px), so a page
// never shows an empty gap under the shorter box. Ilya asked for this twice;
// these checks keep it from coming back.
const { test, expect } = require("./fixtures");

const TOLERANCE = 2; // px

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "two columns only exist on wide screens");
});

/** Bottom edge of the box that contains the heading with this exact text. */
async function bottomOf(page, headingText, boxSelector = "section") {
  const heading = page.getByRole("heading", { name: headingText, exact: true }).first();
  await expect(heading).toBeVisible();
  return heading.evaluate((el, sel) => el.closest(sel).getBoundingClientRect().bottom, boxSelector);
}

async function expectSameBottom(page, left, right, boxSelector) {
  const a = await bottomOf(page, left, boxSelector);
  const b = await bottomOf(page, right, boxSelector);
  expect(Math.abs(a - b), `"${left}" ends at ${a}px, "${right}" at ${b}px`).toBeLessThanOrEqual(TOLERANCE);
}

for (const id of ["siesta-key", "st-pete-beach", "fort-myers-beach", "clearwater-beach"]) {
  test(`beach page columns end level: ${id}`, async ({ page }) => {
    await page.goto(`/beaches/${id}`);
    await expectSameBottom(page, "In the water", "Check before you go");
    await expectSameBottom(page, "Nearby", "Local tips");
  });
}

test("beach page columns end level even without the hourly timeline", async ({ page }) => {
  await page.route("**/api/beaches**", async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    const strip = (b) => b && b.today && (b.today.timeline = null);
    if (Array.isArray(body.data)) body.data.forEach(strip);
    else strip(body.data);
    await route.fulfill({ response: res, json: body });
  });
  await page.goto("/beaches/siesta-key");
  await expect(page.getByRole("heading", { name: "Your beach day" })).toHaveCount(0);
  await expectSameBottom(page, "In the water", "Check before you go");
});

test("utility calculator: form and result are the same height", async ({ page }) => {
  await page.goto("/calculator");
  const form = page.locator("form").first();
  const formBottom = async () => form.evaluate((el) => el.getBoundingClientRect().bottom);

  // before calculating, the placeholder box matches the form
  const placeholder = await bottomOf(page, "Your monthly estimate", "div");
  expect(Math.abs(placeholder - (await formBottom()))).toBeLessThanOrEqual(TOLERANCE);

  await page.getByRole("button", { name: "Calculate Estimate" }).click();
  const result = await bottomOf(page, "Monthly estimate for Tampa, Studio", "div");
  expect(Math.abs(result - (await formBottom()))).toBeLessThanOrEqual(TOLERANCE);
});

test("contact page: both sides end level", async ({ page }) => {
  await page.goto("/contact");
  await expectSameBottom(page, "Business and partnerships", "Send a message");
});

test("beach map: map and list are the same height", async ({ page }) => {
  await page.goto("/map");
  const list = page.getByRole("navigation", { name: "Beaches by flag" });
  await expect(list).toBeVisible();
  const [mapBottom, listBottom] = await list.evaluate((el) => [
    el.previousElementSibling.getBoundingClientRect().bottom,
    el.getBoundingClientRect().bottom,
  ]);
  expect(Math.abs(mapBottom - listBottom)).toBeLessThanOrEqual(TOLERANCE);
});

test("home page: feature cards in a row are the same height", async ({ page }) => {
  await page.goto("/");
  const heights = await page
    .getByRole("heading", { level: 3 })
    .filter({ hasText: /^(Beach Finder|Beach map|Compare beaches|Utility costs)$/ })
    .evaluateAll((hs) => hs.map((h) => Math.round(h.closest("a").getBoundingClientRect().height)));
  expect(heights).toHaveLength(4);
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(TOLERANCE);
});
