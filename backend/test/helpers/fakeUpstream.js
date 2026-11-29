// Fake Open-Meteo + NWS responses, shared by backend tests and the E2E mock
// backend (e2e/mock-backend.js). Times are built around "now" so tides and
// rain windows are always in the future, whatever day the tests run.
const beaches = require("../../src/data/beaches");

const OFFSET = -5 * 3600; // EST, as Open-Meteo reports for Florida in winter

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// "YYYY-MM-DDTHH:00" in beach-local time, n hours starting at local midnight.
function localHours(now, n) {
  const local = new Date(now.getTime() + OFFSET * 1000);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return Array.from({ length: n }, (_, i) =>
    new Date(midnight + i * 3600e3).toISOString().slice(0, 16)
  );
}

function localNow(now) {
  return new Date(now.getTime() + OFFSET * 1000).toISOString().slice(0, 13) + ":00";
}

function forecastPayload(now = new Date()) {
  const h = localHours(now, 48);
  const day = h[0].slice(0, 10);
  return beaches.map(() => ({
    utc_offset_seconds: OFFSET,
    current: {
      time: localNow(now),
      temperature_2m: 78.4,
      wind_speed_10m: 7.2,
      uv_index: 4.6,
      weather_code: 1,
    },
    daily: {
      time: [day],
      sunrise: [`${day}T07:02`],
      sunset: [`${day}T17:38`],
      uv_index_max: [5.1],
      precipitation_probability_max: [20],
    },
    hourly: {
      time: h,
      precipitation_probability: h.map((_, i) => (i % 24 >= 15 && i % 24 <= 16 ? 60 : 10)),
      temperature_2m: h.map((_, i) => 70 + Math.min(i % 24, 14)),
      uv_index: h.map((_, i) => Math.max(0, 9 - Math.abs((i % 24) - 13) * 1.5)),
      wind_speed_10m: h.map(() => 7.2),
      weather_code: h.map((_, i) => (i % 24 >= 15 && i % 24 <= 16 ? 61 : 1)),
    },
  }));
}

function marinePayload(now = new Date()) {
  const t = localHours(now, 48);
  const levels = t.map((_, i) => 0.4 * Math.cos((2 * Math.PI * i) / 12.42));
  return beaches.map(() => ({
    utc_offset_seconds: OFFSET,
    current: {
      time: localNow(now),
      sea_surface_temperature: 72.1,
      wave_height: 0.45,
      wave_period: 4.2,
    },
    hourly: { time: t, sea_level_height_msl: levels },
  }));
}

// FWC red tide samples: background near Siesta Key, "low" (50,000 cells/L)
// off Fort Myers Beach, nothing near the other beaches.
function redTidePayload(now = new Date()) {
  const day = 24 * 3600e3;
  const sample = (lat, lon, count, daysAgo, location) => ({
    attributes: {
      SAMPLE_DATE: now.getTime() - daysAgo * day,
      LOCATION: location,
      COUNT_: count,
      LATITUDE: lat,
      LONGITUDE: lon,
    },
  });
  return {
    features: [
      sample(27.268, -82.556, 0, 1, "Siesta Key Beach"),
      sample(26.452, -81.952, 50000, 2, "Fort Myers Beach Pier"),
      sample(26.452, -81.952, 2000000, 6, "Fort Myers Beach Pier"), // older, ignored
    ],
  };
}

function ripAlert(now = new Date()) {
  return {
    properties: {
      id: "urn:test:rip",
      event: "Rip Current Statement",
      headline: "Rip Current Statement issued by NWS Tampa Bay",
      severity: "Moderate",
      urgency: "Expected",
      onset: new Date(now.getTime() - 3600e3).toISOString(),
      ends: new Date(now.getTime() + 8 * 3600e3).toISOString(),
      senderName: "NWS Tampa Bay Ruskin FL",
      description: "* WHAT...Dangerous rip currents.",
      instruction: "Swim near a lifeguard.",
    },
  };
}

/**
 * Returns a fetch replacement. Every upstream the backend can call is
 * answered here; anything else throws so a new, unmocked call fails loudly.
 * Options:
 *   ripAlertBeaches: ids that get an active Rip Current Statement
 *   openMeteoStatus: set to 429/500 to simulate an outage
 *   redTideStatus: set to 500 to simulate an FWC outage
 */
function createFakeFetch({
  ripAlertBeaches = ["siesta-key"],
  openMeteoStatus = 200,
  redTideStatus = 200,
  passthrough,
} = {}) {
  const calls = [];
  async function fakeFetch(url, opts) {
    const u = String(url);
    calls.push(u);
    const now = new Date();
    if (u.startsWith("https://api.open-meteo.com/")) {
      return openMeteoStatus === 200
        ? json(forecastPayload(now))
        : json({ error: true, reason: "fake outage" }, openMeteoStatus);
    }
    if (u.startsWith("https://marine-api.open-meteo.com/")) {
      return openMeteoStatus === 200
        ? json(marinePayload(now))
        : json({ error: true, reason: "fake outage" }, openMeteoStatus);
    }
    if (u.startsWith("https://gis.myfwc.com/")) {
      return redTideStatus === 200
        ? json(redTidePayload(now))
        : json({ error: { message: "fake outage" } }, redTideStatus);
    }
    if (u.startsWith("https://api.weather.gov/alerts/active")) {
      const point = new URL(u).searchParams.get("point");
      const hit = beaches.find(
        (b) => `${b.latitude},${b.longitude}` === point && ripAlertBeaches.includes(b.id)
      );
      return json({ type: "FeatureCollection", features: hit ? [ripAlert(now)] : [] });
    }
    if (u.startsWith("https://api.weather.gov/"))
      return json({ title: "Fake NWS forecast down" }, 503);
    if (passthrough && /^http:\/\/(127\.0\.0\.1|localhost)/.test(u)) return passthrough(url, opts);
    throw new Error(`fakeUpstream: unexpected request to ${u}`);
  }
  fakeFetch.calls = calls;
  return fakeFetch;
}

module.exports = {
  createFakeFetch,
  forecastPayload,
  marinePayload,
  redTidePayload,
  ripAlert,
  json,
  OFFSET,
};
