// Red tide from FWC samples (src/services/redTideService.js), network stubbed.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const redTide = require("../src/services/redTideService");
const { redTidePayload, json } = require("./helpers/fakeUpstream");

const DAY = 24 * 3600e3;
const NOW = Date.parse("2026-11-29T15:00:00Z");
const row = (lat, lon, count, daysAgo, location = "Site") => ({
  at: new Date(NOW - daysAgo * DAY).toISOString(),
  location,
  count,
  lat,
  lon,
});

test("FWC cell counts map onto FWC's own categories", () => {
  assert.equal(redTide.levelFor(0).level, "not-present");
  assert.equal(redTide.levelFor(1000).level, "not-present");
  assert.equal(redTide.levelFor(1001).level, "very-low");
  assert.equal(redTide.levelFor(10001).level, "low");
  assert.equal(redTide.levelFor(100001).level, "medium");
  assert.equal(redTide.levelFor(1000001).level, "high");
  assert.deepEqual(
    [0, 5000, 50000, 500000, 5e6].map((c) => redTide.levelFor(c).score),
    ["None", "Low", "Medium", "High", "High"]
  );
});

test("a beach with no sample within 8 km says so and gets no level", () => {
  const r = redTide.readingFor(27.0, -82.4, [row(26.0, -81.8, 900000, 1)]);
  assert.equal(r.status, "no-recent-sample");
  assert.equal(r.level, null);
  assert.equal(r.scoreStatus, null, "no sample must never read as 'None'");
});

test("uses the latest sample per site and the worst site nearby", () => {
  const rows = [
    row(27.268, -82.556, 3000000, 6), // old high reading, same site as the next
    row(27.268, -82.556, 500, 1), // latest at that site: background
    row(27.3, -82.57, 20000, 2, "North site"), // another site 4 km away: low
  ];
  const r = redTide.readingFor(27.2668, -82.5545, rows);
  assert.equal(r.status, "sampled");
  assert.equal(r.level, "low");
  assert.equal(r.scoreStatus, "Medium");
  assert.equal(r.maxCellsPerLiter, 20000);
  assert.equal(r.sampledOn, "2026-11-27");
  assert.equal(r.location, "North site");
  assert.equal(r.sites, 2);
  assert.ok(r.nearestKm < 1);
});

test("bad rows are skipped, an error response throws", () => {
  const rows = redTide.normalize({
    features: [
      { attributes: { SAMPLE_DATE: NOW, COUNT_: 10, LATITUDE: 27, LONGITUDE: -82 } },
      { attributes: { SAMPLE_DATE: NOW, COUNT_: null, LATITUDE: 27, LONGITUDE: -82 } },
      { attributes: { SAMPLE_DATE: "yesterday", COUNT_: 10, LATITUDE: 27, LONGITUDE: -82 } },
    ],
  });
  assert.equal(rows.length, 1);
  assert.throws(() => redTide.normalize({ error: { message: "Invalid query" } }), /Invalid query/);
  assert.throws(() => redTide.normalize({}), /features/);
});

test("query asks FWC for the last 14 days around our beaches only", () => {
  const u = new URL(redTide.buildQueryUrl(new Date(NOW)));
  assert.equal(u.searchParams.get("where"), "SAMPLE_DATE >= DATE '2026-11-15'");
  assert.equal(u.searchParams.get("f"), "json");
  const box = JSON.parse(u.searchParams.get("geometry"));
  assert.ok(box.xmin < -82.8 && box.xmax > -81.8 && box.ymin < 26.2 && box.ymax > 28);
});

test("live fetch: beaches get readings; an outage reports unavailable, never 'None'", async () => {
  const realFetch = global.fetch;
  try {
    redTide.reset();
    global.fetch = async () => json({ error: { message: "down" } }, 500);
    await redTide.refresh();
    assert.equal(redTide.getStatus().status, "unavailable");
    const down = redTide.getBeachRedTide("siesta-key");
    assert.equal(down.status, "unavailable");
    assert.equal(down.scoreStatus, null);

    global.fetch = async () => json(redTidePayload());
    await redTide.refresh();
    assert.equal(redTide.getStatus().status, "live");
    assert.equal(redTide.getBeachRedTide("siesta-key").level, "not-present");
    assert.equal(redTide.getBeachRedTide("siesta-key").scoreStatus, "None");
    const fmb = redTide.getBeachRedTide("fort-myers-beach");
    assert.equal(fmb.level, "low"); // latest sample, not the older 2M one
    assert.equal(fmb.maxCellsPerLiter, 50000);
    assert.equal(redTide.getBeachRedTide("clearwater-beach").status, "no-recent-sample");

    // A later failure keeps the last good samples but marks the feed stale.
    global.fetch = async () => {
      throw new Error("socket hang up");
    };
    await redTide.refresh();
    assert.equal(redTide.getStatus().status, "stale");
    assert.equal(redTide.getBeachRedTide("fort-myers-beach").level, "low");
  } finally {
    global.fetch = realFetch;
    redTide.reset();
  }
});
