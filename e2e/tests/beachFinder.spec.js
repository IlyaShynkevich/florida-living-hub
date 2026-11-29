// Beach Finder: list, region filter, flip cards, link to details.
const { test, expect } = require("./fixtures");

const cards = (page) => page.getByRole("button", { name: /showing (the overview|today's conditions)/ });

test.beforeEach(async ({ page }) => {
  await page.goto("/beach-finder");
  await expect(cards(page)).toHaveCount(17);
});

test("lists all 17 beaches in four regions", async ({ page }) => {
  for (const region of ["Sarasota Area", "Charlotte County Area", "Tampa Bay Area", "Southwest Florida / Naples Area"]) {
    await expect(page.getByRole("heading", { level: 2, name: new RegExp(region) })).toBeVisible();
  }
  await expect(page.getByText("Gulf Coast Beta · 17 beaches")).toBeVisible();
});

test("region filter shows only that region", async ({ page }) => {
  const filters = page.getByRole("group", { name: "Filter by region" });
  await filters.getByRole("button", { name: "Southwest Florida / Naples Area" }).click();
  await expect(cards(page)).toHaveCount(4);
  await expect(page.getByRole("heading", { level: 2, name: /Sarasota Area/ })).toHaveCount(0);
  await filters.getByRole("button", { name: "All Regions" }).click();
  await expect(cards(page)).toHaveCount(17);
});

test("a card flips to today's conditions and back", async ({ page }) => {
  const card = page.getByRole("button", { name: /^Lido Key Beach: showing the overview/ });
  await card.click();
  const flipped = page.getByRole("button", { name: /^Lido Key Beach: showing today's conditions/ });
  await expect(flipped).toHaveAttribute("aria-pressed", "true");
  await flipped.click();
  await expect(page.getByRole("button", { name: /^Lido Key Beach: showing the overview/ })).toHaveAttribute("aria-pressed", "false");
});

test("cards flip with the keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard only");
  const card = page.getByRole("button", { name: /^Lido Key Beach: showing the overview/ });
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Lido Key Beach: showing today's conditions/ })).toBeFocused();
});

test("every beach photo loads", async ({ page }) => {
  const imgs = page.getByRole("img", { name: /shoreline$/ });
  await expect(imgs).toHaveCount(17);
  for (const img of await imgs.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0 && !el.src.includes("placeholder"))).toBe(true);
  }
});

test("View Details opens the beach page", async ({ page }) => {
  const card = page.getByRole("button", { name: /^Naples Pier/ });
  await card.getByRole("link", { name: /View Details/ }).first().click();
  await expect(page).toHaveURL(/\/beaches\/naples-pier$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Naples");
});
