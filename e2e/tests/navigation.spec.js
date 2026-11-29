// Navbar on desktop, bottom tab bar on phones, footer everywhere.
const { test, expect } = require("./fixtures");

test("desktop navbar reaches every main page", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navbar");
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
  const nav = page.locator("nav").first();
  for (const [name, h1] of [
    ["Beach Finder", "Beach Finder"],
    ["Map", "Beach map"],
    ["Compare beaches", "Compare beaches"],
    ["Utility costs", "Florida utility costs"],
    ["About", "About Florida Living Hub"],
  ]) {
    await nav.getByRole("link", { name: new RegExp(`^${name}`) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  }
  // The logo is the way home.
  await nav.getByRole("link", { name: /Florida Living Hub$/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is your beach good today?");
});

test("phone bottom tab bar is visible and works", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "Main navigation" });
  await expect(tabs).toBeVisible();
  for (const [tab, h1] of [
    ["Beaches", "Beach Finder"],
    ["Map", "Beach map"],
    ["Compare", "Compare beaches"],
    ["Utility", "Florida utility costs"],
    ["About", "About Florida Living Hub"],
  ]) {
    await tabs.getByRole("link", { name: tab }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(tabs.getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
  }
  // The logo in the top bar is the way home.
  await page.getByRole("link", { name: /Florida Living Hub$/ }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is your beach good today?");
});

test("phone tab bar does not cover the footer", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/contact");
  // Pages load on demand: wait for the real page, not its placeholder.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact us");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const copy = page.getByText(/© \d{4} Florida Living Hub/);
  const bar = await page.getByRole("navigation", { name: "Main navigation" }).boundingBox();
  const text = await copy.boundingBox();
  expect(text.y + text.height).toBeLessThanOrEqual(bar.y + 1);
});

test("footer links open each legal page and contact", async ({ page }) => {
  for (const [link, h1] of [
    ["Privacy", "Privacy Policy"],
    ["Terms", "Terms of Use"],
    ["Beach safety", "Beach safety disclaimer"],
    ["Contact", "Contact us"],
  ]) {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  }
});

test("safety disclaimer banner links to the full page", async ({ page }) => {
  await page.goto("/beach-finder");
  await page.getByRole("link", { name: "Read the full safety disclaimer" }).click();
  await expect(page).toHaveURL(/\/safety$/);
});

test("contact page is a placeholder with a disabled form", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(4);
  await expect(page.getByRole("button", { name: /Send/ })).toBeDisabled();
  await expect(page.locator('a[href^="mailto:"], a[href^="tel:"]')).toHaveCount(0);
});
