// What visitors see when the backend is down or the weather feed is degraded.
const { test, expect } = require("./fixtures");

test.beforeEach(() => {
  // The site logs failed requests on purpose (to help debugging).
  test.info().annotations.push({ type: "allow-console-errors" });
});

test("home page offers a retry when the API is down, and recovers", async ({ page }) => {
  let down = true;
  await page.route("**/api/beaches", (route) => (down ? route.fulfill({ status: 503, body: "{}" }) : route.fallback()));
  await page.goto("/");
  await expect(page.getByText("Live data is unavailable right now. Try again in a moment.")).toBeVisible();
  down = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByAltText("Siesta Key Beach, Sarasota")).toBeVisible();
});

test("Beach Finder shows an error when the API is down", async ({ page }) => {
  await page.route("**/api/beaches", (route) => route.abort());
  await page.goto("/beach-finder");
  await expect(page.getByText(/Could not load beach data/)).toBeVisible();
});

test("typical-values fallback is clearly labelled", async ({ page }) => {
  await page.route("**/api/beaches", async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.meta.liveData = { ...body.meta.liveData, status: "typical", typicalMonth: "November" };
    body.data = body.data.map((b) => ({
      ...b,
      dataStatus: "typical",
      typicalMonth: "November",
      beachScore: null,
      liveDataError: "Live weather is temporarily unavailable. Showing typical November values for this coast – not today's conditions.",
    }));
    await route.fulfill({ response: res, json: body });
  });
  await page.goto("/beach-finder");
  await expect(page.getByText(/Numbers shown are typical for November, not today/)).toBeVisible();
  await expect(page.getByText("Typical for Month")).toHaveCount(17);
});
