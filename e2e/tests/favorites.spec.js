// Favorite beaches: saved in this browser only (localStorage, no cookies).
const { test, expect } = require("./fixtures");

test("save a beach, see it under Your favorites, and it is still there after a reload", async ({ page, context }) => {
  await page.goto("/beaches/siesta-key");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Siesta Key Beach");
  await page.getByRole("button", { name: "Save Siesta Key Beach to favorites" }).click();
  await expect(page.getByRole("button", { name: "Remove Siesta Key Beach from favorites" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.goto("/beach-finder");
  await page.getByRole("button", { name: "Your favorites (1)" }).click();
  await expect(page.getByRole("button", { name: /showing the overview/ })).toHaveCount(1);

  await page.reload();
  await expect(page.getByRole("button", { name: "Your favorites (1)" })).toBeVisible();
  expect(await context.cookies()).toEqual([]);
});

test("the privacy page explains favorites are saved on the device", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Saved on your device" })).toBeVisible();
  await expect(page.getByText(/beaches you mark as favorites/)).toBeVisible();
});
