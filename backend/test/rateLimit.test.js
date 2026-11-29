// Open-Meteo answers 429 (shared-IP daily quota used up, as on Render):
// the app must back off, switch to the NWS backup, label it, and remember the
// back-off across restarts. Network is stubbed; no real API is called.
const fs = require("fs");
const os = require("os");
const path = require("path");

const CACHE = path.join(os.tmpdir(), `flh-weather-test-${process.pid}.json`);
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = CACHE;

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const beaches = require("../src/data/beaches");

const realFetch = global.fetch;
const calls = { openMeteo: 0, points: 0, hourly: 0 };

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function hourlyPayload() {
  const start = Date.now() - 30 * 60 * 1000;
  const periods = Array.from({ length: 12 }, (_, i) => ({
    startTime: new Date(start + i * 3600e3).toISOString(),
    endTime: new Date(start + (i + 1) * 3600e3).toISOString(),
    temperature: 77,
    temperatureUnit: "F",
    windSpeed: "5 to 10 mph",
    shortForecast: i === 0 ? "Mostly Sunny" : "Chance Showers And Thunderstorms",
    probabilityOfPrecipitation: { unitCode: "wmoUnit:percent", value: i === 0 ? 10 : 55 },
  }));
  return { properties: { periods } };
}

test.before(() => {
  try {
    fs.unlinkSync(CACHE);
  } catch {
    // cache file may not exist yet
  }
  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u.includes("open-meteo.com")) {
      calls.openMeteo += 1;
      return json(
        { error: true, reason: "Daily API request limit exceeded. Please try again tomorrow." },
        429
      );
    }
    if (u.startsWith("https://api.weather.gov/points/")) {
      calls.points += 1;
      const [lat, lon] = u.split("/points/")[1].split(",");
      return json({
        properties: {
          forecastHourly: `https://api.weather.gov/gridpoints/TBW/${lat}/${lon}/forecast/hourly`,
        },
      });
    }
    if (u.includes("/forecast/hourly")) {
      calls.hourly += 1;
      return json(hourlyPayload());
    }
    if (u.startsWith("https://api.weather.gov/alerts/active")) return json({ features: [] });
    return realFetch(url, opts);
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

test("429 -> back off, serve NWS backup, label it", async () => {
  const weather = require("../src/services/weatherService");
  const app = express();
  app.use("/api/beaches", require("../src/routes/beaches"));
  const server = app.listen(0);
  try {
    const res = await realFetch(`http://127.0.0.1:${server.address().port}/api/beaches/siesta-key`);
    const body = await res.json();

    // Only the forecast call was made; the marine call was skipped after the 429.
    assert.equal(calls.openMeteo, 1);
    assert.equal(calls.points, beaches.length);
    assert.equal(calls.hourly, beaches.length);

    const status = body.meta.liveData;
    assert.equal(status.status, "fallback");
    assert.ok(status.rateLimitedUntil, "back-off time is reported");
    assert.equal(status.backup.beachesLoaded, beaches.length);

    const b = body.data;
    assert.equal(b.dataStatus, "backup-weather");
    assert.equal(b.airTemperature, 77);
    assert.equal(b.windSpeed, 10);
    assert.equal(b.weatherCondition, "Sunny");
    assert.equal(b.uvIndex, null, "UV is never invented");
    assert.equal(b.waterTemperature, null);
    assert.match(b.liveDataError, /National Weather Service/);
    assert.equal(
      typeof b.beachScore,
      "number",
      "NWS weather is live, so the beach still gets a score"
    );
    assert.ok(b.recommendation.warnings.some((w) => /UV index isn.t included/.test(w)));
    assert.equal(b.today.rainOutlook.wetWindow.peakChance, 55);

    // A second refresh inside the back-off window must NOT call Open-Meteo again.
    await weather.refresh();
    assert.equal(calls.openMeteo, 1);

    // The back-off is persisted, so a restart won't hammer Open-Meteo either.
    const saved = JSON.parse(fs.readFileSync(CACHE, "utf8"));
    assert.ok(saved.rateLimitedUntil > Date.now() + 25 * 60 * 1000);
  } finally {
    server.close();
  }
});

test("NWS text and wind parsing", () => {
  const { shortForecastToCondition, parseWindMph } = require("../src/services/nwsWeather");
  assert.equal(shortForecastToCondition("Slight Chance Showers And Thunderstorms"), "Stormy");
  assert.equal(shortForecastToCondition("Chance Rain Showers"), "Rainy");
  assert.equal(shortForecastToCondition("Partly Sunny"), "Partly Cloudy");
  assert.equal(shortForecastToCondition("Mostly Clear"), "Sunny");
  assert.equal(shortForecastToCondition("Mostly Cloudy"), "Cloudy");
  assert.equal(shortForecastToCondition("Sunny"), "Sunny");
  assert.equal(shortForecastToCondition("Something new"), null);
  assert.equal(parseWindMph("5 to 10 mph"), 10);
  assert.equal(parseWindMph("15 mph"), 15);
  assert.equal(parseWindMph(""), null);
});
