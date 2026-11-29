// What visitors see when the backend is down or the weather feed is degraded.
const { test, expect } = require("./fixtures");

test.beforeEach(async ({ page }) => {
  // The site logs failed requests on purpose (to help debugging).
  test.info().annotations.push({ type: "allow-console-errors" });
  // No saved snapshot unless a test says so, so the "down" states are shown.
  await page.route("**/api/beaches-snapshot", (route) => route.fulfill({ status: 404, body: "" }));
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

test("a saved snapshot fills the page while the API is down, clearly labeled", async ({ page }) => {
  await page.unroute("**/api/beaches-snapshot");
  await page.route("**/api/beaches", (route) => route.fulfill({ status: 503, body: "{}" }));
  await page.goto("/");
  await expect(page.getByAltText("Siesta Key Beach, Sarasota")).toBeVisible();
  await expect(page.getByText(/Saved conditions from 15 min ago/)).toBeVisible();
  await expect(page.getByText(/Live data could not load/)).toBeVisible();
});

test("saved beaches from an earlier visit show at once on the next one", async ({ page }) => {
  await page.goto("/beach-finder");
  await expect(page.getByRole("heading", { level: 2, name: /Sarasota Area/ })).toBeVisible();
  // Backend now hangs: the page must still fill straight away from the saved copy.
  await page.route("**/api/beaches", () => {});
  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name: /Sarasota Area/ })).toBeVisible();
  await expect(page.getByText(/Saved conditions from/)).toBeVisible();
});
