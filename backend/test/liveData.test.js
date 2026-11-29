// End-to-end check of the live-data pipeline with the network stubbed out:
// fake Open-Meteo + NWS payloads go in, /api/beaches comes out.
// Run with: npm test
// Never touch the real on-disk weather cache from tests.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");

const beaches = require("../src/data/beaches");

const realFetch = global.fetch;
const OFFSET = -5 * 3600; // EST

function hours(startLocal, n) {
  const base = Date.parse(`${startLocal}Z`);
  return Array.from({ length: n }, (_, i) =>
    new Date(base + i * 3600e3).toISOString().slice(0, 16)
  );
}

function forecastPayload() {
  return beaches.map(() => ({
    utc_offset_seconds: OFFSET,
    current: {
      time: "2026-11-29T12:00",
      temperature_2m: 78.4,
      wind_speed_10m: 7.2,
      uv_index: 4.6,
      weather_code: 1,
    },
    daily: {
      time: ["2026-11-29"],
      sunrise: ["2026-11-29T07:02"],
      sunset: ["2026-11-29T17:38"],
      uv_index_max: [5.1],
      precipitation_probability_max: [70],
    },
    hourly: {
      time: hours("2026-11-29T00:00", 24),
      // dry until 3 PM, wet 3–6 PM, dry after
      precipitation_probability: Array.from({ length: 24 }, (_, h) =>
        h >= 15 && h < 18 ? 70 : 10
      ),
    },
  }));
}

function marinePayload() {
  const t = hours("2026-11-29T00:00", 48);
  // ~12.4 h semi-diurnal tide, 0.4 m amplitude
  const levels = t.map((_, i) => 0.4 * Math.cos((2 * Math.PI * i) / 12.42));
  return beaches.map(() => ({
    utc_offset_seconds: OFFSET,
    current: {
      time: "2026-11-29T12:00",
      sea_surface_temperature: 72.1,
      wave_height: 0.45,
      wave_period: 4.2,
    },
    hourly: { time: t, sea_level_height_msl: levels },
  }));
}

const RIP_ALERT = {
  properties: {
    id: "urn:test:1",
    event: "Rip Current Statement",
    headline: "Rip Current Statement issued by NWS Tampa Bay",
    severity: "Moderate",
    urgency: "Expected",
    onset: "2026-11-29T07:00:00-05:00",
    ends: "2026-11-29T19:00:00-05:00",
    senderName: "NWS Tampa Bay Ruskin FL",
    description: "* WHAT...Dangerous rip currents.",
    instruction: "Swim near a lifeguard.",
  },
};

function json(body) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

test.before(() => {
  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u.startsWith("https://api.open-meteo.com/")) return json(forecastPayload());
    if (u.startsWith("https://marine-api.open-meteo.com/")) return json(marinePayload());
    if (u.startsWith("https://api.weather.gov/alerts/active")) {
      assert.ok(opts.headers["User-Agent"], "NWS requires a User-Agent");
      // Siesta Key gets a rip current statement, everyone else is quiet.
      const point = new URL(u).searchParams.get("point");
      const siesta = beaches.find((b) => b.id === "siesta-key");
      const features = point === `${siesta.latitude},${siesta.longitude}` ? [RIP_ALERT] : [];
      return json({ type: "FeatureCollection", features });
    }
    return realFetch(url, opts);
  };
});

test.after(() => {
  global.fetch = realFetch;
});

test("/api/beaches merges weather extras and NWS alerts", async () => {
  const app = express();
  app.use("/api/beaches", require("../src/routes/beaches"));
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await realFetch(`http://127.0.0.1:${port}/api/beaches`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.meta.liveData.status, "live");
    assert.equal(body.meta.alertsData.status, "live");

    const siesta = body.data.find((b) => b.id === "siesta-key");
    assert.equal(siesta.ripCurrent.status, "alert");
    assert.equal(siesta.ripCurrentRisk, "High");
    assert.equal(siesta.alerts.length, 1);
    assert.ok(siesta.recommendation.warnings.some((w) => /high rip current/i.test(w)));

    const lido = body.data.find((b) => b.id === "lido-key");
    assert.equal(lido.ripCurrent.status, "no-alert");
    assert.equal(lido.ripCurrent.label, "No NWS warning");
    assert.equal(lido.ripCurrentRisk, null, "no alert must never be reported as a risk level");

    const t = lido.today;
    assert.equal(t.sunrise, "2026-11-29T12:02:00.000Z");
    assert.equal(t.sunset, "2026-11-29T22:38:00.000Z");
    assert.equal(t.waveHeightFt, 1.5);
    assert.equal(t.wavePeriodSeconds, 4);
    assert.equal(t.rainChanceMaxToday, 70);
    assert.ok(Array.isArray(t.tides));
    assert.deepEqual(t.missing, []);

    // Beach day timeline: the daylight hours 7 am to 5 pm, rain from 3 pm rated poor.
    assert.ok(t.timeline, "timeline is present");
    assert.equal(t.timeline.hours.length, 11);
    assert.equal(t.timeline.hours[0].at, "2026-11-29T12:00:00.000Z");
    const threePm = t.timeline.hours.find((h) => h.at === "2026-11-29T20:00:00.000Z");
    assert.equal(threePm.rain, 70);
    assert.equal(threePm.quality, "poor");
  } finally {
    server.close();
  }
});

test("tide extremes are found between hours", () => {
  const { findTideExtremes } = require("../src/services/weatherService");
  const t = hours("2026-11-29T00:00", 30);
  const levels = t.map((_, i) => 0.4 * Math.cos((2 * Math.PI * (i - 3.5)) / 12.42));
  const ev = findTideExtremes(t, levels, OFFSET);
  assert.equal(ev[0].type, "high");
  // true peak at 03:30 local = 08:30Z; parabola refinement gets within ~10 min
  const diffMin = Math.abs(Date.parse(ev[0].at) - Date.parse("2026-11-29T08:30:00Z")) / 60000;
  assert.ok(diffMin < 10, `high tide off by ${diffMin} min`);
  assert.equal(ev[1].type, "low");
  assert.equal(ev[0].heightFt, 1.3);
});

test("rain outlook only looks at hours still ahead", () => {
  const { rainOutlook } = require("../src/services/weatherService");
  const rainHours = hours("2026-11-29T00:00", 24).map((h, i) => ({
    at: new Date(Date.parse(`${h}Z`) + 5 * 3600e3).toISOString(),
    chance: i >= 15 && i < 18 ? 70 : 10,
  }));
  const noon = new Date("2026-11-29T17:00:00Z"); // 12 PM EST
  const out = rainOutlook(rainHours, noon);
  assert.equal(out.maxChanceRestOfDay, 70);
  assert.equal(out.wetWindow.start, "2026-11-29T20:00:00.000Z"); // 3 PM EST
  assert.equal(out.wetWindow.end, "2026-11-29T23:00:00.000Z"); // 6 PM EST

  const evening = new Date("2026-11-30T00:00:00Z"); // 7 PM EST
  assert.equal(rainOutlook(rainHours, evening).wetWindow, null);
});

test("rip current derivation never invents a level", () => {
  const { deriveRipCurrent } = require("../src/services/alertsService");
  assert.deepEqual(deriveRipCurrent([]).status, "no-alert");
  assert.equal(deriveRipCurrent([]).risk, null);
  assert.equal(
    deriveRipCurrent([
      { event: "Beach Hazards Statement", description: "Moderate rip currents and rough surf." },
    ]).risk,
    "Moderate"
  );
  assert.equal(
    deriveRipCurrent([{ event: "Beach Hazards Statement", headline: "High risk of rip currents" }])
      .risk,
    "High"
  );
  assert.equal(
    deriveRipCurrent([{ event: "Heat Advisory", description: "Hot." }]).status,
    "no-alert"
  );
});
