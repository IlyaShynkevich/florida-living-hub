// Red tide from FWC samples (faked in mock-backend via test/helpers/fakeUpstream.js):
// Fort Myers Beach has a "low" sample, Siesta Key "not present", Clearwater none nearby.
const { test, expect } = require("./fixtures");

test("a beach with a recent FWC sample shows its level and sample date", async ({ page }) => {
  await page.goto("/beaches/fort-myers-beach");
  const meters = page.getByRole("list", { name: "Today's conditions" });
  const tide = meters.getByRole("listitem").filter({ hasText: "Red tide" });
  await expect(tide).toContainText("Low");
  await expect(tide).toContainText(/FWC sample from [A-Z][a-z]{2} \d{1,2} at Fort Myers Beach Pier/);
  await expect(page.getByText(/Low red tide levels in FWC samples nearby/).first()).toBeVisible();
});

test("a beach without a nearby sample says so instead of claiming no red tide", async ({ page }) => {
  await page.goto("/beaches/clearwater-beach");
  const tide = page.getByRole("list", { name: "Today's conditions" }).getByRole("listitem").filter({ hasText: "Red tide" });
  await expect(tide).toContainText("No recent sample");
  await expect(tide).not.toContainText("Not present");
});

test("no demo red tide wording is left on the site", async ({ page }) => {
  for (const path of ["/beach-finder", "/beaches/siesta-key", "/about", "/safety"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/red tide is demo|demo red tide|red tide \(demo/i)).toHaveCount(0);
  }
});
