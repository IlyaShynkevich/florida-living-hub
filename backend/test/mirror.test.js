// Open-Meteo 429 on our own IP -> read the snapshot GitHub Actions publishes
// (the "mirror") and serve FULL data, labelled live.
process.env.WEATHER_CACHE_FILE = "off";
process.env.WEATHER_MIRROR_URL = "https://mirror.test/weather-snapshot.json";

const test = require("node:test");
const assert = require("node:assert/strict");

const realFetch = global.fetch;
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
let mirrorCalls = 0;

test("rate-limited -> GitHub mirror snapshot is used as live data", async () => {
  const fetchedAt = new Date(Date.now() - 20 * 60 * 1000).toISOString();
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes("open-meteo.com"))
      return json({ error: true, reason: "Daily API request limit exceeded." }, 429);
    if (u.startsWith("https://mirror.test/")) {
      mirrorCalls += 1;
      return json({
        version: 1,
        fetchedAt,
        snapshot: [
          [
            "siesta-key",
            {
              airTemperature: 70,
              waterTemperature: 71,
              windSpeed: 9,
              uvIndex: 3.2,
              weatherCondition: "Cloudy",
              issues: [],
              extras: null,
            },
          ],
        ],
        rateLimitedUntil: 0,
        rateLimitStreak: 0,
      });
    }
    if (u.startsWith("https://api.weather.gov/")) return json({}, 503);
    throw new Error(`unexpected ${u}`);
  };
  try {
    const weather = require("../src/services/weatherService");
    await weather.refresh();
    const s = weather.getStatus();
    assert.equal(mirrorCalls, 1);
    assert.equal(s.status, "live");
    assert.equal(s.via, "github-mirror");
    assert.ok(s.rateLimitedUntil, "still backing off our own Open-Meteo calls");
    const c = weather.getConditions("siesta-key");
    assert.equal(c.source, "open-meteo");
    assert.equal(c.uvIndex, 3.2);
    assert.equal(c.waterTemperature, 71);
    weather.stop();
  } finally {
    global.fetch = realFetch;
  }
});
