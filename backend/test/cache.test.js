// A restart (nodemon in dev, a Render restart) must reuse a recent snapshot
// from disk instead of spending Open-Meteo quota again.
const fs = require("fs");
const os = require("os");
const path = require("path");

const CACHE = path.join(os.tmpdir(), `flh-weather-cache-test-${process.pid}.json`);
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = CACHE;

const test = require("node:test");
const assert = require("node:assert/strict");

test("recent cached snapshot is reused without any request", async () => {
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  fs.writeFileSync(
    CACHE,
    JSON.stringify({
      version: 1,
      fetchedAt: tenMinAgo,
      snapshot: [["siesta-key", { airTemperature: 80, issues: [], extras: null }]],
      rateLimitedUntil: 0,
      rateLimitStreak: 0,
    })
  );
  const realFetch = global.fetch;
  let requests = 0;
  global.fetch = async () => {
    requests += 1;
    throw new Error("no network in this test");
  };
  try {
    const weather = require("../src/services/weatherService");
    await weather.ensureReady();
    assert.equal(requests, 0);
    assert.equal(weather.getStatus().status, "live");
    assert.equal(weather.getConditions("siesta-key").airTemperature, 80);
    weather.stop();
  } finally {
    global.fetch = realFetch;
    fs.unlinkSync(CACHE);
  }
});
