// Beach detail page: score, sections, amenities, alerts, back button.
const { test, expect } = require("./fixtures");

test("Siesta Key shows its rip current alert and Caution", async ({ page }) => {
  await page.goto("/beaches/siesta-key");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Siesta Key Beach");
  await expect(page.getByText("Rip Current Statement", { exact: true })).toBeVisible();
  await expect(page.getByText(/high rip current risk/i).first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Beach flag status: Caution" }).first()).toBeVisible();
});

test("detail page has every section", async ({ page }) => {
  await page.goto("/beaches/lido-key");
  for (const h of [
    "Why this score",
    "Sun, tides and waves",
    "In the water",
    "Amenities",
    "Check before you go",
  ]) {
    await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  }
  await expect(page.getByRole("img", { name: "Beach flag status: Go" }).first()).toBeVisible();
});

test("amenities list all seven rows with official sources", async ({ page }) => {
  await page.goto("/beaches/fort-de-soto");
  const amenities = page.getByRole("region", { name: "Amenities" });
  for (const row of ["Parking", "Restrooms", "Showers", "Lifeguards", "Dogs", "Accessibility", "Food"]) {
    await expect(amenities.getByText(row, { exact: true })).toBeVisible();
  }
  // Sources sit in a collapsed <details>; open it like a visitor would.
  await amenities.getByText(/^Sources \(\d+\)$/).click();
  const links = amenities.getByRole("link");
  await expect(links.first()).toBeVisible();
  for (const l of await links.all()) await expect(l).toHaveAttribute("href", /^https:\/\//);
});

test("official source links open in a new tab", async ({ page }) => {
  await page.goto("/beaches/naples-pier");
  const link = page.getByRole("link", { name: /NWS Miami beach & surf forecast/ });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
});

test("Back returns to the Beach Finder", async ({ page }) => {
  await page.goto("/beach-finder");
  await page.getByRole("button", { name: /^Venice Beach/ }).getByRole("link", { name: /View details/ }).first().click();
  await expect(page).toHaveURL(/\/beaches\/venice-beach$/);
  await page.getByRole("button", { name: "← Back" }).click();
  await expect(page).toHaveURL(/\/beach-finder$/);
});

test("the first screen shows the score gauge and seven meters", async ({ page }) => {
  await page.goto("/beaches/siesta-key");
  const glance = page.getByRole("region", { name: "Today at a glance" });
  await expect(glance.getByText(/^\d{1,3}$/).first()).toBeVisible();
  await expect(glance.getByText("Beach score of 100")).toBeVisible();
  const meters = glance.getByRole("list", { name: "Today's conditions" }).getByRole("listitem");
  await expect(meters).toHaveCount(7); // six conditions + red tide
  await expect(meters.first()).toContainText("Stay out of the water");
  // The verdict is on screen without scrolling, on laptops and phones.
  const box = await glance.boundingBox();
  expect(box.y).toBeLessThan(page.viewportSize().height);
});

test("compare link sits at the top of the beach page", async ({ page }) => {
  await page.goto("/beaches/siesta-key");
  await page.getByRole("link", { name: "Compare with other beaches" }).click();
  await expect(page).toHaveURL(/\/compare\?beaches=siesta-key$/);
});

test("an unknown beach shows a clear error", async ({ page }) => {
  test.info().annotations.push({ type: "allow-console-errors" }); // the 404 is logged by the browser
  await page.goto("/beaches/atlantis");
  await expect(page.getByText(/Could not load beach: Request failed: 404/)).toBeVisible();
});

test("beach page shows today's hour-by-hour beach day timeline", async ({ page }) => {
  await page.goto("/beaches/lido-key");
  const card = page.getByRole("region", { name: "Your beach day" });
  await expect(card).toBeVisible();
  // Fake forecast: sunrise 7:02 am, sunset 5:38 pm -> the 7 am to 5 pm hours.
  const hours = card.getByRole("list", { name: "Hour by hour" }).getByRole("listitem");
  await expect(hours).toHaveCount(11);
  await expect(hours.first()).toHaveAttribute("aria-label", /^7a: /);
  // The fake 3-4 pm rain shows as poor hours.
  await expect(hours.nth(8)).toHaveAttribute("data-quality", "poor");
  await expect(card.getByTestId("best-time")).toHaveText(
    /^(Best time today: \d{1,2} (am|pm) – \d{1,2} (am|pm)|No good beach hours left today\.|Daylight is over\. Check back tomorrow\.)$/
  );
});
