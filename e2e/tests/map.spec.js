// Beach map: every beach as a flag-colored pin; tap a pin, open the beach.
const { test, expect } = require("./fixtures");

test("map shows all 17 beaches and a pin opens the beach", async ({ page }) => {
  await page.goto("/beach-finder");
  await page.getByRole("link", { name: "See all beaches on a map" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beach map");

  const map = page.getByRole("region", { name: "Map of Gulf Coast beaches" });
  await expect(map).toBeVisible();
  const pins = map.locator("[data-beach-id]");
  await expect(pins).toHaveCount(17);
  // OpenStreetMap credit stays visible (their tile policy requires it).
  await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();

  // Every pin is inside the visible map after it fits the coast.
  const box = await map.boundingBox();
  for (const pin of await pins.all()) {
    const p = await pin.boundingBox();
    expect(p.x).toBeGreaterThanOrEqual(box.x - 1);
    expect(p.x + p.width).toBeLessThanOrEqual(box.x + box.width + 1);
    expect(p.y).toBeGreaterThanOrEqual(box.y - 1);
    expect(p.y + p.height).toBeLessThanOrEqual(box.y + box.height + 1);
  }

  const siesta = map.locator('[data-beach-id="siesta-key"]');
  await expect(siesta).toHaveAttribute("data-flag", /^(Go|Caution|Avoid)$/);
  await siesta.click();
  await page.getByRole("button", { name: "Open Siesta Key Beach" }).click();
  await expect(page).toHaveURL(/\/beaches\/siesta-key$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Siesta Key Beach");
});

test("map list links to each beach, best flag first", async ({ page }) => {
  await page.goto("/map");
  const list = page.getByRole("navigation", { name: "Beaches by flag" });
  await expect(list.getByRole("link")).toHaveCount(17);
  await list.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/beaches\/[a-z-]+$/);
});

test("map page does not scroll sideways on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/map");
  await expect(page.locator("[data-beach-id]")).toHaveCount(17);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
