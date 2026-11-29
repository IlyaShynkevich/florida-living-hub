// Beach comparison: pick 2 or 3 beaches and see the facts side by side.
const { test, expect } = require("./fixtures");

test("compare two beaches from Beach Finder, then add a third", async ({ page }) => {
  await page.goto("/beach-finder");
  await page.getByRole("link", { name: "Compare beaches side by side" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Compare beaches");

  await page.getByLabel("First beach").selectOption({ label: "Siesta Key Beach" });
  await page.getByLabel("Second beach").selectOption({ label: "Lido Key Beach" });
  const table = page.getByRole("table", { name: "Beach comparison" });
  await expect(table).toBeVisible();
  await expect(table.locator("thead tr").first().locator("th").nth(1)).toHaveText("Siesta Key Beach");
  await expect(table.locator("thead tr").first().locator("th").nth(2)).toHaveText("Lido Key Beach");
  await expect(page).toHaveURL(/\/compare\?beaches=siesta-key%2Clido-key|\/compare\?beaches=siesta-key,lido-key/);

  await page.getByLabel("Third beach (optional)").selectOption({ label: "Clearwater Beach" });
  await expect(table.locator("thead tr").first().locator("th")).toHaveCount(4);
  // Better/worse highlights and a per-beach summary.
  await expect(table.getByRole("rowheader", { name: "Summary" })).toBeVisible();
  await expect(table.locator("td[data-mark='better']").first()).toBeVisible();
  await expect(table.locator("td[data-mark='worse']").first()).toBeVisible();
});

test("a beach page links to the comparison with that beach chosen", async ({ page }) => {
  await page.goto("/beaches/siesta-key");
  await page.getByRole("link", { name: "Compare Siesta Key Beach with other beaches" }).click();
  await expect(page.getByLabel("First beach")).toHaveValue("siesta-key");
  await expect(page.getByText("Choose at least two beaches to compare them.")).toBeVisible();
});

test("the comparison table scrolls inside itself on a phone, not the whole page", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/compare?beaches=siesta-key,lido-key,clearwater-beach");
  await expect(page.getByRole("table")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // The fact names stay readable while scrolling sideways.
  await expect(page.getByRole("rowheader", { name: "Water temperature" })).toBeVisible();
});
