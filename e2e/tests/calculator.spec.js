// Utility calculator against the real backend math.
const { test, expect } = require("./fixtures");

test("default form: Tampa, Studio, 1 person, internet = $173/mo", async ({ page }) => {
  await page.goto("/calculator");
  await page.getByRole("button", { name: "Calculate Estimate" }).click();
  await expect(page.getByText("Estimated Monthly Utilities – Tampa, Studio")).toBeVisible();
  // 80 electricity + (20 + 1 × 8) water + 65 internet
  await expect(page.getByText("$173/mo")).toBeVisible();
});

test("Miami, 3 Bedroom, 4 people, no internet = $270/mo", async ({ page }) => {
  await page.goto("/calculator");
  const selects = page.locator("select");
  await selects.nth(0).selectOption("Miami");
  await selects.nth(1).selectOption("3 Bedroom");
  await page.locator('input[name="numberOfPeople"]').fill("4");
  await page.getByLabel(/Include Internet/).uncheck();
  await page.getByRole("button", { name: "Calculate Estimate" }).click();
  // 210 electricity + (28 + 4 × 8) water
  await expect(page.getByText("$270/mo")).toBeVisible();
  await expect(page.getByText(/rough estimates/)).toBeVisible();
});

test("too many people shows the server's error", async ({ page }) => {
  test.info().annotations.push({ type: "allow-console-errors" }); // the 400 is logged by the browser
  await page.goto("/calculator");
  const people = page.locator('input[name="numberOfPeople"]');
  // Get past the browser's own min/max check to reach the API.
  await people.evaluate((el) => el.removeAttribute("max"));
  await people.fill("9");
  await page.getByRole("button", { name: "Calculate Estimate" }).click();
  await expect(page.getByText(/Number of people must be 1–5/)).toBeVisible();
});
