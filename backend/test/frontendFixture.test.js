// The frontend tests use a saved /api/beaches response
// (frontend/src/test/fixtures/beaches.json). If the API gains, loses or
// renames a field, this fails so the fixture is regenerated with
// `npm run fixture` instead of the frontend tests silently testing old data.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const fixture = require("../../frontend/src/test/fixtures/beaches.json");
const { createApp } = require("../src/app");
const { createFakeFetch } = require("./helpers/fakeUpstream");

// Only compare keys; values like times and nulls legitimately differ.
function keysOf(value, prefix = "") {
  if (Array.isArray(value)) return value.length ? keysOf(value[0], `${prefix}[]`) : [];
  if (value && typeof value === "object") {
    return Object.keys(value).flatMap((k) => [
      `${prefix}.${k}`,
      ...keysOf(value[k], `${prefix}.${k}`),
    ]);
  }
  return [];
}

test("frontend fixture matches the current API shape (run `npm run fixture` if not)", async () => {
  const realFetch = global.fetch;
  global.fetch = createFakeFetch({ ripAlertBeaches: ["siesta-key"] });
  const server = createApp({ allowedOrigins: [], isProduction: false }).listen(0);
  try {
    const live = await (
      await realFetch(`http://127.0.0.1:${server.address().port}/api/beaches`)
    ).json();
    assert.equal(fixture.data.length, live.data.length);
    const liveSiesta = live.data.find((b) => b.id === "siesta-key");
    const fixSiesta = fixture.data.find((b) => b.id === "siesta-key");
    assert.deepEqual(new Set(keysOf(fixSiesta)), new Set(keysOf(liveSiesta)));
    assert.deepEqual(new Set(keysOf(fixture.meta)), new Set(keysOf(live.meta)));
  } finally {
    global.fetch = realFetch;
    server.close();
    require("../src/services/weatherService").stop();
    require("../src/services/alertsService").stop();
  }
});
