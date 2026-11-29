// When Open-Meteo is rate-limited AND the NWS backup is down, the site must
// still show something: first the last known reading (with its age), and if
// there is none, typical values for the month – never "unavailable".
const fs = require("fs");
const os = require("os");
const path = require("path");

const CACHE = path.join(os.tmpdir(), `flh-weather-never-${process.pid}.json`);
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = CACHE;

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const realFetch = global.fetch;
const json = (b, status = 200) => new Response(JSON.stringify(b), { status });

async function getBeach(id) {
  const app = express();
  app.use("/api/beaches", require("../src/routes/beaches"));
  const server = app.listen(0);
  try {
    const res = await realFetch(`http://127.0.0.1:${server.address().port}/api/beaches/${id}`);
    return await res.json();
  } finally {
    server.close();
  }
}

test.before(() => {
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("open-meteo.com"))
      return json({ error: true, reason: "Daily API request limit exceeded." }, 429);
    if (u.startsWith("https://api.weather.gov/alerts/active")) return json({ features: [] });
    if (u.startsWith("https://api.weather.gov/")) return json({ title: "Service down" }, 503);
    throw new Error(`unexpected ${u}`);
  };
});
test.after(() => {
  global.fetch = realFetch;
  try {
    fs.unlinkSync(CACHE);
  } catch {
    // cache file may not exist yet
  }
});

test("last known reading (5 h old) is shown with its age, capped at Caution", async () => {
  const fiveHoursAgo = new Date(Date.now() - 5 * 3600e3).toISOString();
  fs.writeFileSync(
    CACHE,
    JSON.stringify({
      version: 1,
      fetchedAt: fiveHoursAgo,
      snapshot: [
        [
          "lido-key",
          {
            airTemperature: 78,
            waterTemperature: 71,
            windSpeed: 6,
            uvIndex: 3,
            weatherCondition: "Sunny",
            observedAt: "2026-11-29T09:00",
            issues: [],
            extras: null,
          },
        ],
      ],
      rateLimitedUntil: 0,
      rateLimitStreak: 0,
    })
  );

  const body = await getBeach("lido-key");
  assert.equal(body.meta.liveData.status, "stale");
  const b = body.data;
  assert.equal(b.dataStatus, "last-known");
  assert.equal(b.airTemperature, 78);
  assert.equal(b.waterTemperature, 71);
  assert.equal(b.weatherAgeMinutes, 300);
  assert.match(b.liveDataError, /5 hours ago/);
  assert.notEqual(b.status, "Go");
  assert.match(b.recommendation.warnings[0], /5 hours old/);

  // A beach missing from the cached snapshot drops to typical values, not "unavailable".
  const other = (await getBeach("siesta-key")).data;
  assert.equal(other.dataStatus, "typical");
  assert.ok(other.airTemperature > 60);
  assert.equal(other.beachScore, null, "typical values are never scored");
  assert.match(other.liveDataError, /typical/);
});
