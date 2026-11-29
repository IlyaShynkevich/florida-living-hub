/**
 * BACKUP weather source – National Weather Service hourly forecast.
 *
 * Used only when Open-Meteo is blocked (e.g. HTTP 429 "Daily API request limit
 * exceeded", which happens on hosts like Render where many apps share one
 * outbound IP and therefore one Open-Meteo free quota). NWS is free, has no
 * key and no shared daily quota of that kind.
 *
 * What NWS can give us:      air temperature, wind, sky/weather condition,
 *                            hourly rain chance.
 * What it CANNOT give us:    UV index, water temperature, waves, tides,
 *                            sunrise/sunset. Those stay null and the UI shows
 *                            "–" – never an estimate.
 *
 * Two requests per beach:
 *   1. GET /points/{lat},{lon}  -> the beach's hourly-forecast URL (cached for
 *      the life of the process; it never changes for a fixed point)
 *   2. GET that forecastHourly URL
 */

const beaches = require("../data/beaches");
const { fetchNwsJson } = require("./nwsClient");

const CONCURRENCY = 4;
const BEACH_TZ = "America/New_York";

/** beachId -> forecastHourly URL */
const hourlyUrlCache = new Map();

let snapshot = null; // Map beachId -> conditions (same shape as weatherService)
let fetchedAt = null;
let lastError = null;
const beachErrors = new Map();

function logWarn(message) {
  console.warn(`[weather:nws-backup] WARN ${message}`);
}
function logInfo(message) {
  console.log(`[weather:nws-backup] ${message}`);
}

/** NWS shortForecast text -> the vocabulary calculateBeachScore() understands. */
function shortForecastToCondition(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  const s = text.toLowerCase();
  if (/thunder|t-storm|tropical storm|hurricane/.test(s)) return "Stormy";
  if (/rain|shower|drizzle/.test(s)) return "Rainy";
  if (/partly/.test(s)) return "Partly Cloudy";
  if (/mostly sunny|mostly clear/.test(s)) return "Sunny";
  if (/cloudy|overcast|fog|haze/.test(s)) return "Cloudy";
  if (/sunny|clear|fair/.test(s)) return "Sunny";
  return null;
}

/** "10 mph" | "5 to 10 mph" | 12 -> the highest number, or null. */
function parseWindMph(value) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
  if (typeof value !== "string") return null;
  const nums = (value.match(/\d+(\.\d+)?/g) || []).map(Number);
  return nums.length ? Math.round(Math.max(...nums)) : null;
}

function beachDay(iso) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: BEACH_TZ });
}

/** Turns a forecastHourly response into the conditions shape weatherService serves. */
function conditionsFromHourly(json, now = new Date()) {
  const periods = (json && json.properties && json.properties.periods) || [];
  const nowMs = now.getTime();
  const current = periods.find((p) => Date.parse(p.endTime) > nowMs) || null;
  const issues = [
    "Backup source: NWS forecast (Open-Meteo unavailable) – no UV, water temperature, waves or tides",
  ];

  const airTemperature =
    current && typeof current.temperature === "number"
      ? Math.round(
          current.temperatureUnit === "C" ? (current.temperature * 9) / 5 + 32 : current.temperature
        )
      : null;
  const windSpeed = current ? parseWindMph(current.windSpeed) : null;
  const weatherCondition = current ? shortForecastToCondition(current.shortForecast) : null;
  if (!current) issues.push("NWS returned no current forecast period");
  else if (weatherCondition === null)
    issues.push(`unrecognised NWS forecast text "${current.shortForecast}"`);

  const today = beachDay(now.toISOString());
  const rainHours = periods
    .filter((p) => beachDay(p.startTime) === today)
    .map((p) => ({
      at: new Date(p.startTime).toISOString(),
      chance:
        p.probabilityOfPrecipitation && typeof p.probabilityOfPrecipitation.value === "number"
          ? p.probabilityOfPrecipitation.value
          : null,
    }))
    .filter((h) => h.chance !== null);

  const hours = periods
    .filter((p) => beachDay(p.startTime) === today)
    .map((p) => ({
      at: new Date(p.startTime).toISOString(),
      temp:
        typeof p.temperature === "number"
          ? p.temperatureUnit === "C"
            ? (p.temperature * 9) / 5 + 32
            : p.temperature
          : null,
      uv: null, // NWS has no UV
      wind: parseWindMph(p.windSpeed),
      rain:
        p.probabilityOfPrecipitation && typeof p.probabilityOfPrecipitation.value === "number"
          ? p.probabilityOfPrecipitation.value
          : null,
      sky: shortForecastToCondition(p.shortForecast),
    }));

  return {
    source: "nws",
    airTemperature,
    waterTemperature: null,
    windSpeed,
    uvIndex: null,
    weatherCondition,
    observedAt: current ? current.startTime : null,
    issues,
    extras: {
      sunrise: null,
      sunset: null,
      uvIndexMax: null,
      waveHeightFt: null,
      wavePeriodSeconds: null,
      rainChanceMaxToday: rainHours.length ? Math.max(...rainHours.map((h) => h.chance)) : null,
      rainHours,
      hours,
      tides: [],
      missing: ["sunrise/sunset", "wave height", "tides", "UV", "water temperature"],
    },
  };
}

async function hourlyUrlFor(beach) {
  if (hourlyUrlCache.has(beach.id)) return hourlyUrlCache.get(beach.id);
  const json = await fetchNwsJson(
    `https://api.weather.gov/points/${beach.latitude},${beach.longitude}`,
    "NWS points API"
  );
  const url = json && json.properties && json.properties.forecastHourly;
  if (!url) throw new Error("NWS points API returned no forecastHourly URL");
  hourlyUrlCache.set(beach.id, url);
  return url;
}

/** Refreshes the backup snapshot. Never throws; per-beach failures are recorded. */
async function refresh() {
  const queue = [...beaches];
  const next = new Map();
  const now = new Date();

  async function worker() {
    while (queue.length > 0) {
      const beach = queue.shift();
      try {
        const url = await hourlyUrlFor(beach);
        const json = await fetchNwsJson(url, "NWS hourly forecast API");
        next.set(beach.id, conditionsFromHourly(json, now));
        beachErrors.delete(beach.id);
      } catch (err) {
        beachErrors.set(beach.id, err.message);
        logWarn(`${beach.id}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  if (next.size === 0) {
    lastError = { message: "NWS backup failed for every beach", at: new Date().toISOString() };
    logWarn(lastError.message);
    return;
  }
  snapshot = next;
  fetchedAt = new Date();
  lastError = null;
  logInfo(`backup weather loaded for ${next.size}/${beaches.length} beaches from NWS`);
}

function getConditions(beachId) {
  return snapshot ? snapshot.get(beachId) || null : null;
}

function getStatus() {
  return {
    source: "National Weather Service hourly forecast (backup)",
    fetchedAt: fetchedAt ? fetchedAt.toISOString() : null,
    beachesLoaded: snapshot ? snapshot.size : 0,
    beachesFailing: [...beachErrors.keys()],
    error: lastError,
  };
}

function hasData() {
  return Boolean(snapshot && snapshot.size > 0);
}

/** Age of the backup snapshot in ms, or Infinity if there is none. */
function ageMs() {
  return fetchedAt ? Date.now() - fetchedAt.getTime() : Infinity;
}

module.exports = {
  refresh,
  getConditions,
  getStatus,
  hasData,
  ageMs,
  // exported for tests
  conditionsFromHourly,
  shortForecastToCondition,
  parseWindMph,
};
