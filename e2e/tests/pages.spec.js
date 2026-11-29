// Every page loads, has the right title, no console errors, no em dashes,
// and no sideways scrolling on any screen size.
const { test, expect } = require("./fixtures");

const PAGES = [
  { path: "/", h1: "Is your beach good today?" },
  { path: "/beach-finder", h1: "Beach Finder" },
  { path: "/beaches/siesta-key", h1: "Siesta Key Beach" },
  { path: "/compare?beaches=siesta-key,lido-key,clearwater-beach", h1: "Compare beaches" },
  { path: "/calculator", h1: "Florida Utility Cost Calculator" },
  { path: "/about", h1: "A calm, honest guide to the Gulf Coast" },
  { path: "/privacy", h1: "Privacy Policy" },
  { path: "/terms", h1: "Terms of Use" },
  { path: "/safety", h1: "Beach Safety Disclaimer" },
  { path: "/contact", h1: "Contact us" },
];

for (const { path, h1 } of PAGES) {
  test(`${path} loads`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    // Wait for any API data so late errors are caught too.
    await page.waitForLoadState("networkidle");

    const text = await page.locator("body").innerText();
    expect(text, "no em dashes on the site").not.toContain("\u2014");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "page must not scroll sideways").toBeLessThanOrEqual(0);
  });
}

test("old /beaches link redirects to the Beach Finder", async ({ page }) => {
  await page.goto("/beaches");
  await expect(page).toHaveURL(/\/beach-finder$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beach Finder");
});

test("a deep link refresh still works (SPA fallback)", async ({ page }) => {
  await page.goto("/privacy");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy Policy");
});

test("skip link jumps to the main content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard only");
  await page.goto("/about");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
});
