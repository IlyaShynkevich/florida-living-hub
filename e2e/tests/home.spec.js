// Home page hero: the live beach picker.
const { test, expect } = require("./fixtures");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows Siesta Key with its live flag", async ({ page }) => {
  await expect(page.getByAltText("Siesta Key Beach, Sarasota")).toBeVisible();
  await expect(page.getByRole("button", { name: "Siesta Key" })).toHaveAttribute("aria-pressed", "true");
  // The mock backend gives Siesta Key a rip current statement.
  await expect(page.getByRole("img", { name: "Beach flag status: Caution" }).first()).toBeVisible();
  await expect(page.getByText("Water temp", { exact: true })).toBeVisible();
  await expect(page.getByText("72°F")).toBeVisible();
});

test("beach picker switches between the four beaches", async ({ page }) => {
  for (const [chip, alt] of [
    ["Clearwater Beach", /^Clearwater Beach,/],
    ["Anna Maria", /^Anna Maria Island Beach,/],
    ["St. Pete Beach", /^St\. Pete Beach,/],
    ["Siesta Key", /^Siesta Key Beach,/],
  ]) {
    await page.getByRole("button", { name: chip }).click();
    await expect(page.getByRole("button", { name: chip })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByAltText(alt)).toBeVisible();
  }
  await page.getByRole("button", { name: "Clearwater Beach" }).click();
  await expect(page.getByRole("img", { name: "Beach flag status: Go" }).first()).toBeVisible();
});

test("hero photo actually loads", async ({ page }) => {
  const img = page.getByAltText("Siesta Key Beach, Sarasota");
  await expect(img).toBeVisible();
  expect(await img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
});

test("'See all 17 beaches' opens the Beach Finder", async ({ page }) => {
  await page.getByRole("link", { name: "See all 17 beaches" }).click();
  await expect(page).toHaveURL(/\/beach-finder$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beach Finder");
});

test("feature card opens the calculator", async ({ page }) => {
  await page.getByText("Utility Cost Calculator", { exact: true }).click();
  await expect(page).toHaveURL(/\/calculator$/);
});
