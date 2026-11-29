/**
 * Live weather service – Open-Meteo.
 *
 * Pulls real conditions for every beach in ../data/beaches.js:
 *   - air temperature, wind speed, UV index, weather code  (api.open-meteo.com/v1/forecast)
 *   - sea surface temperature                              (marine-api.open-meteo.com/v1/marine)
 *
 * Plus "extras" from the same two calls (no extra HTTP requests):
 *   - sunrise / sunset, today's max UV, today's rain chance  (forecast: daily + hourly)
 *   - wave height + period                                   (marine: current)
 *   - approximate high / low tide times                      (marine: hourly sea_level_height_msl)
 * Extras are optional: if one is missing it is left null and noted, but it does
 * NOT mark the beach's core weather as degraded.
 *
 * Both endpoints accept comma-separated coordinate lists, so a full refresh of
 * all 17 beaches costs exactly 2 HTTP calls. At the default 60-minute interval
 * that is ~48 calls/day.
 *
 * ---------------------------------------------------------------------------
 * LICENSING / COMMERCIAL USE
 * Open-Meteo's free tier is NON-COMMERCIAL ONLY and rate-limited to roughly
 * 10,000 API calls per day. This project sits far under that ceiling, but
 * before any real commercial launch a paid Open-Meteo plan (or an equivalent
 * licensed weather provider) is REQUIRED. See https://open-meteo.com/en/pricing
 * ---------------------------------------------------------------------------
 *
 * ERROR POLICY – deliberately loud, no silent fallbacks.
 * Every failure (network error, timeout, non-200, malformed payload, missing or
 * non-numeric field, unknown weather code) is logged to the console with a
 * `[weather]` tag AND recorded in module state, which is surfaced to API clients
 * via the `meta.liveData` block on /api/beaches. Stale cached values are never
 * served as if they were fresh: when a refresh fails the previous snapshot is
 * kept but reported as `stale` with the underlying error attached. Beaches whose
 * live data could not be resolved get null condition values and a
 * `liveDataError` – never a made-up default.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const beaches = require("../data/beaches");
const nwsBackup = require("./nwsWeather");
const { typicalFor } = require("../data/typicalConditions");

// How long an old Open-Meteo reading is still worth showing as "last known"
// (clearly labelled with its age) when nothing fresher is available.
const LAST_KNOWN_MAX_MS = 7 * 24 * 60 * 60 * 1000;

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const MARINE_URL = "https://marine-api.open-meteo.com/v1/marine";

const REFRESH_MINUTES = Number(process.env.WEATHER_REFRESH_MINUTES || 60);
const REQUEST_TIMEOUT_MS = Number(process.env.WEATHER_TIMEOUT_MS || 15000);
// After a failure, retry sooner than the normal cadence so a transient blip
// does not leave the app on stale data for a full refresh interval.
const RETRY_MINUTES = Number(process.env.WEATHER_RETRY_MINUTES || 2);
// Past this age the cached snapshot is reported as "stale" rather than "live".
//
// Deliberately a FIXED 90 minutes, not a multiple of REFRESH_MINUTES. Deriving
// it from the refresh interval meant that slowing refreshes down silently
// widened the outage-detection window too – raising REFRESH_MINUTES from 20 to
// 60 pushed this from 60 minutes to 180, so up to three hours of stale weather
// would still have been reported as live. How often we poll and how long we are
// willing to serve an unrefreshed snapshot are separate decisions, so they are
// now separate constants: tuning the former no longer moves the latter.
//
// 90 minutes leaves room for one missed hourly refresh plus retries before the
// feed is called stale. If REFRESH_MINUTES is ever raised above 90, refreshes
// would age out before the next one lands – see the guard below.
const STALE_AFTER_MINUTES = 90;
const STALE_AFTER_MS = STALE_AFTER_MINUTES * 60 * 1000;

if (REFRESH_MINUTES >= STALE_AFTER_MINUTES) {
  throw new Error(
    `WEATHER_REFRESH_MINUTES (${REFRESH_MINUTES}) must be below the ${STALE_AFTER_MINUTES}-minute ` +
      `staleness threshold, otherwise every snapshot is reported stale before the next refresh lands`
  );
}

// --- module state -----------------------------------------------------------

/** @type {Map<string, object>|null} beachId -> live conditions */
let snapshot = null;
let fetchedAt = null;
let lastError = null; // { message, at, consecutiveFailures }
let lastSuccessAt = null;
let consecutiveFailures = 0;
let refreshTimer = null;
let retryTimer = null;
let readyPromise = null;
let inFlight = null;
let firstRefreshTimer = null;

// --- rate-limit handling ------------------------------------------------------
//
// Open-Meteo's free tier limits requests PER IP ADDRESS (~10k/day). On shared
// hosts like Render's free tier, many unrelated apps leave from the same IP, so
// the daily quota can be used up by OTHER apps and we get HTTP 429 even though
// this app only makes ~2 requests an hour.
//
// After a 429 we stop calling Open-Meteo for a while (30 min, doubling up to
// 3 h) instead of retrying every 2 minutes, and switch to the free NWS backup
// (services/nwsWeather.js) so users still get real temperature, wind, sky and
// rain chance.
const RATE_LIMIT_BASE_MINUTES = 30;
const RATE_LIMIT_MAX_MINUTES = 180;
let rateLimitedUntil = 0; // epoch ms; 0 = not rate-limited
let rateLimitStreak = 0;

// --- GitHub mirror -------------------------------------------------------------
//
// A GitHub Actions job (.github/workflows/weather-snapshot.yml) calls
// Open-Meteo every 30 minutes from GitHub's servers – which are NOT on
// Render's exhausted shared IP – and publishes the result as a JSON file on
// the `weather-data` branch. When our own Open-Meteo call is rate-limited we
// read that file instead: full data (UV, water, waves, tides, sun times), still
// free, no keys. Same file format as the on-disk cache below.
// WEATHER_MIRROR_URL=off disables it.
const MIRROR_URL =
  process.env.WEATHER_MIRROR_URL === "off"
    ? null
    : process.env.WEATHER_MIRROR_URL ||
      "https://raw.githubusercontent.com/IlyaShynkevich/florida-living-hub/weather-data/weather-snapshot.json";
const MIRROR_RETRY_MINUTES = 15;
let usingMirror = false;

/**
 * Adopts the mirror's snapshot if it is fresh and newer than what we have.
 * Returns true when it did. Never throws.
 */
async function tryMirror() {
  if (!MIRROR_URL) return false;
  try {
    const res = await fetch(`${MIRROR_URL}?t=${Date.now()}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.version !== 1 || !Array.isArray(data.snapshot) || !data.fetchedAt) {
      throw new Error("unexpected file format");
    }
    const mirrorAt = Date.parse(data.fetchedAt);
    const age = Date.now() - mirrorAt;
    if (!(age >= 0 && age <= STALE_AFTER_MS)) {
      logWarn(`mirror snapshot is ${Math.round(age / 60000)} min old – not using it`);
      return false;
    }
    if (fetchedAt && mirrorAt <= fetchedAt.getTime()) return openMeteoIsFresh();
    snapshot = new Map(data.snapshot);
    fetchedAt = new Date(mirrorAt);
    lastSuccessAt = fetchedAt;
    lastError = null;
    consecutiveFailures = 0;
    usingMirror = true;
    saveCache();
    logInfo(`using Open-Meteo data from the GitHub mirror (${Math.round(age / 60000)} min old)`);
    return true;
  } catch (err) {
    logWarn(`GitHub weather mirror unavailable: ${err.message}`);
    return false;
  }
}

// --- on-disk cache ------------------------------------------------------------
//
// The last good Open-Meteo snapshot (and any active rate-limit back-off) is
// saved to a small JSON file. A restart – nodemon reloading on every save in
// local dev, or a Render restart – reuses it instead of spending quota again.
// Set WEATHER_CACHE_FILE=off to disable.
const CACHE_FILE =
  process.env.WEATHER_CACHE_FILE === "off"
    ? null
    : process.env.WEATHER_CACHE_FILE ||
      path.join(os.tmpdir(), "florida-living-hub-weather-cache.json");

function saveCache() {
  if (!CACHE_FILE) return;
  try {
    const data = {
      version: 1,
      fetchedAt: fetchedAt ? fetchedAt.toISOString() : null,
      snapshot: snapshot ? [...snapshot.entries()] : null,
      rateLimitedUntil,
      rateLimitStreak,
    };
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data));
  } catch (err) {
    logWarn(`could not write cache file ${CACHE_FILE}: ${err.message}`);
  }
}

/** Loads the cache file if present. Returns the cached snapshot's age in ms, or null. */
function loadCache() {
  if (!CACHE_FILE || !fs.existsSync(CACHE_FILE)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
    if (data.version !== 1) return null;
    if (data.rateLimitedUntil > Date.now()) {
      rateLimitedUntil = data.rateLimitedUntil;
      rateLimitStreak = data.rateLimitStreak || 1;
      logInfo(
        `cache: Open-Meteo still rate-limited until ${new Date(rateLimitedUntil).toISOString()}`
      );
    }
    if (!data.fetchedAt || !Array.isArray(data.snapshot)) return null;
    const age = Date.now() - Date.parse(data.fetchedAt);
    // Kept up to a week as a labelled "last known" reading; older is dropped.
    if (!(age >= 0 && age < LAST_KNOWN_MAX_MS)) return null;
    snapshot = new Map(data.snapshot);
    fetchedAt = new Date(data.fetchedAt);
    lastSuccessAt = fetchedAt;
    logInfo(
      `cache: reusing Open-Meteo snapshot from ${data.fetchedAt} (${Math.round(age / 60000)} min old)`
    );
    return age;
  } catch (err) {
    logWarn(`could not read cache file ${CACHE_FILE}: ${err.message}`);
    return null;
  }
}

function snapshotAgeMs() {
  return fetchedAt ? Date.now() - fetchedAt.getTime() : Infinity;
}

function openMeteoIsFresh() {
  return Boolean(snapshot) && snapshotAgeMs() <= STALE_AFTER_MS;
}

// --- logging ----------------------------------------------------------------

function logError(message, detail) {
  console.error(`[weather] ERROR ${message}${detail ? ` :: ${detail}` : ""}`);
}

function logWarn(message) {
  console.warn(`[weather] WARN ${message}`);
}

function logInfo(message) {
  console.log(`[weather] ${message}`);
}

// --- helpers ----------------------------------------------------------------

/**
 * WMO weather code -> the vocabulary calculateBeachScore() understands.
 * Returns null for codes we do not recognise so the caller can flag it
 * rather than silently guessing "Sunny".
 */
function weatherCodeToCondition(code) {
  if (code === 0 || code === 1) return "Sunny";
  if (code === 2) return "Partly Cloudy";
  if (code === 3 || code === 45 || code === 48) return "Cloudy";
  if ((code >= 51 && code <= 67) || (code >= 71 && code <= 77) || (code >= 80 && code <= 86)) {
    return "Rainy";
  }
  if (code >= 95 && code <= 99) return "Stormy";
  return null;
}

async function fetchJson(url, source) {
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (err) {
    const kind =
      err.name === "TimeoutError" || err.name === "AbortError"
        ? `timed out after ${REQUEST_TIMEOUT_MS}ms`
        : `request failed (${err.name}: ${err.message})`;
    throw new Error(`${source} ${kind}`);
  }

  if (!res.ok) {
    let body;
    try {
      body = (await res.text()).slice(0, 300);
    } catch {
      body = "<unreadable body>";
    }
    const err = new Error(`${source} returned HTTP ${res.status} ${res.statusText} :: ${body}`);
    err.status = res.status;
    throw err;
  }

  let json;
  try {
    json = await res.json();
  } catch (err) {
    throw new Error(`${source} returned a non-JSON body (${err.message})`);
  }

  // With comma-separated coordinates Open-Meteo returns an array, one entry per
  // location, in request order. Anything else means our request shape changed or
  // the upstream contract did – neither is something to paper over.
  if (!Array.isArray(json)) {
    const detail =
      json && json.error
        ? `an API error: ${json.reason}`
        : "an object, expected an array of locations";
    throw new Error(`${source} returned ${detail}`);
  }
  if (json.length !== beaches.length) {
    throw new Error(`${source} returned ${json.length} locations, expected ${beaches.length}`);
  }
  return json;
}

/** Pulls a finite number out of an Open-Meteo `current` block, or records why it could not. */
function readNumber(current, field, beachId, issues) {
  const value = current ? current[field] : undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    issues.push(`${field} missing or non-numeric (got ${JSON.stringify(value)})`);
    logWarn(
      `${beachId}: ${field} missing or non-numeric in Open-Meteo response (got ${JSON.stringify(value)})`
    );
    return null;
  }
  return value;
}

const METERS_TO_FEET = 3.28084;

/** Like readNumber, but for optional "extras": a gap is logged, never counted as degraded weather. */
function optionalNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Open-Meteo returns local wall-clock strings ("2026-11-29T07:02") plus the
 * location's utc_offset_seconds. Converts one to a real ISO-8601 UTC timestamp
 * so the frontend can format it without guessing the zone.
 */
function localToIso(localString, utcOffsetSeconds) {
  if (typeof localString !== "string") return null;
  const ms = Date.parse(`${localString}Z`);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms - (utcOffsetSeconds || 0) * 1000).toISOString();
}

/**
 * Finds high and low tides in an hourly sea-level series. Each turning point is
 * refined with a parabola through its neighbours, so times land between hours
 * instead of snapping to the top of the hour.
 */
function findTideExtremes(times, levels, utcOffsetSeconds) {
  if (!Array.isArray(times) || !Array.isArray(levels)) return [];
  const events = [];
  for (let i = 1; i < levels.length - 1; i++) {
    const a = optionalNumber(levels[i - 1]);
    const b = optionalNumber(levels[i]);
    const c = optionalNumber(levels[i + 1]);
    if (a === null || b === null || c === null) continue;
    let type = null;
    if (b >= a && b > c) type = "high";
    else if (b <= a && b < c) type = "low";
    if (!type) continue;

    const denom = a - 2 * b + c;
    const offsetHours = denom === 0 ? 0 : Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom));
    const baseIso = localToIso(times[i], utcOffsetSeconds);
    if (!baseIso) continue;
    const at = new Date(Date.parse(baseIso) + offsetHours * 3600 * 1000).toISOString();
    events.push({ type, at, heightFt: Math.round(b * METERS_TO_FEET * 10) / 10 });
  }
  return events;
}

/** Hourly rain chance for today as [{ at (UTC ISO), chance }]. */
function readRainHours(fLoc) {
  const hourly = fLoc && fLoc.hourly;
  if (!hourly || !Array.isArray(hourly.time) || !Array.isArray(hourly.precipitation_probability)) {
    return [];
  }
  return hourly.time
    .map((t, i) => ({
      at: localToIso(t, fLoc.utc_offset_seconds),
      chance: optionalNumber(hourly.precipitation_probability[i]),
    }))
    .filter((h) => h.at && h.chance !== null);
}

/**
 * Every hourly forecast row for the timeline as
 * [{ at (UTC ISO), temp, uv, wind, rain, sky }]. Missing values stay null.
 */
function readHours(fLoc) {
  const hourly = fLoc && fLoc.hourly;
  if (!hourly || !Array.isArray(hourly.time)) return [];
  const col = (name) => (Array.isArray(hourly[name]) ? hourly[name] : []);
  const temp = col("temperature_2m");
  const uv = col("uv_index");
  const wind = col("wind_speed_10m");
  const rain = col("precipitation_probability");
  const code = col("weather_code");
  return hourly.time
    .map((t, i) => {
      const c = optionalNumber(code[i]);
      return {
        at: localToIso(t, fLoc.utc_offset_seconds),
        temp: optionalNumber(temp[i]),
        uv: optionalNumber(uv[i]),
        wind: optionalNumber(wind[i]),
        rain: optionalNumber(rain[i]),
        sky: c === null ? null : weatherCodeToCondition(c),
      };
    })
    .filter((h) => h.at);
}

/**
 * Rain outlook for the REST of today, worked out at request time so it never
 * talks about hours that have already passed: the highest remaining chance, and
 * the first stretch of hours at or above 40% (Florida's classic afternoon storm
 * window).
 */
function rainOutlook(rainHours, now = new Date()) {
  const nowMs = now.getTime();
  const upcoming = (rainHours || []).filter((h) => Date.parse(h.at) + 3600 * 1000 > nowMs);
  if (upcoming.length === 0) return { maxChanceRestOfDay: null, wetWindow: null };

  const maxChanceRestOfDay = Math.max(...upcoming.map((h) => h.chance));
  let wetWindow = null;
  for (const h of upcoming) {
    if (h.chance >= 40) {
      if (!wetWindow) wetWindow = { start: h.at, end: h.at, peakChance: h.chance };
      wetWindow.end = h.at;
      wetWindow.peakChance = Math.max(wetWindow.peakChance, h.chance);
    } else if (wetWindow) {
      break;
    }
  }
  if (wetWindow) {
    // `end` is the start of the last wet hour; the window runs to the end of it.
    wetWindow.end = new Date(Date.parse(wetWindow.end) + 3600 * 1000).toISOString();
  }
  return { maxChanceRestOfDay, wetWindow };
}

function buildExtras(fLoc, mLoc, beachId) {
  const daily = fLoc && fLoc.daily;
  const fOffset = fLoc && fLoc.utc_offset_seconds;
  const mCurrent = mLoc && mLoc.current;
  const mHourly = mLoc && mLoc.hourly;

  const waveHeightM = optionalNumber(mCurrent && mCurrent.wave_height);
  const wavePeriodS = optionalNumber(mCurrent && mCurrent.wave_period);
  const tides = findTideExtremes(
    mHourly && mHourly.time,
    mHourly && mHourly.sea_level_height_msl,
    mLoc && mLoc.utc_offset_seconds
  );

  const extras = {
    sunrise: localToIso(daily && daily.sunrise && daily.sunrise[0], fOffset),
    sunset: localToIso(daily && daily.sunset && daily.sunset[0], fOffset),
    uvIndexMax: optionalNumber(daily && daily.uv_index_max && daily.uv_index_max[0]),
    waveHeightFt: waveHeightM === null ? null : Math.round(waveHeightM * METERS_TO_FEET * 10) / 10,
    wavePeriodSeconds: wavePeriodS === null ? null : Math.round(wavePeriodS),
    rainChanceMaxToday: optionalNumber(
      daily && daily.precipitation_probability_max && daily.precipitation_probability_max[0]
    ),
    rainHours: readRainHours(fLoc),
    hours: readHours(fLoc),
    tides,
  };

  const missing = [];
  if (!extras.sunrise || !extras.sunset) missing.push("sunrise/sunset");
  if (extras.waveHeightFt === null) missing.push("wave height");
  if (tides.length === 0) missing.push("tides");
  if (extras.rainHours.length === 0) missing.push("rain chance");
  if (missing.length > 0) {
    logWarn(`${beachId}: optional extras missing from Open-Meteo: ${missing.join(", ")}`);
  }
  extras.missing = missing;
  return extras;
}

function buildUrl(base, params) {
  const qs = new URLSearchParams({
    latitude: beaches.map((b) => b.latitude).join(","),
    longitude: beaches.map((b) => b.longitude).join(","),
    temperature_unit: "fahrenheit",
    timezone: "America/New_York",
    ...params,
  });
  return `${base}?${qs.toString()}`;
}

// --- the refresh ------------------------------------------------------------

async function refreshNow() {
  const startedAt = Date.now();

  const forecastUrl = buildUrl(FORECAST_URL, {
    current: "temperature_2m,wind_speed_10m,uv_index,weather_code",
    daily: "sunrise,sunset,uv_index_max,precipitation_probability_max",
    // Same single request: the extra hourly columns feed the beach day timeline.
    hourly: "precipitation_probability,temperature_2m,uv_index,wind_speed_10m,weather_code",
    forecast_days: "1",
    wind_speed_unit: "mph",
  });
  const marineUrl = buildUrl(MARINE_URL, {
    current: "sea_surface_temperature,wave_height,wave_period",
    // Sea level including tides. Two days so "next high/low" still works late
    // in the evening.
    hourly: "sea_level_height_msl",
    forecast_days: "2",
  });

  // Both endpoints must succeed. A partial refresh would mean quietly mixing
  // fresh air data with an old sea temperature – exactly the kind of invisible
  // drift this service exists to prevent. They run one after the other so a
  // 429 on the first doesn't spend quota on the second.
  const forecast = await fetchJson(forecastUrl, "Open-Meteo forecast API");
  const marine = await fetchJson(marineUrl, "Open-Meteo marine API");

  const next = new Map();
  let beachesWithIssues = 0;

  beaches.forEach((beach, i) => {
    const issues = [];
    const fCurrent = forecast[i] && forecast[i].current;
    const mCurrent = marine[i] && marine[i].current;

    if (!fCurrent) {
      issues.push("forecast API returned no `current` block for this location");
      logWarn(`${beach.id}: forecast API returned no 'current' block`);
    }
    if (!mCurrent) {
      issues.push("marine API returned no `current` block for this location");
      logWarn(`${beach.id}: marine API returned no 'current' block`);
    }

    const airTemperature = readNumber(fCurrent, "temperature_2m", beach.id, issues);
    const windSpeed = readNumber(fCurrent, "wind_speed_10m", beach.id, issues);
    const uvIndex = readNumber(fCurrent, "uv_index", beach.id, issues);
    const weatherCode = readNumber(fCurrent, "weather_code", beach.id, issues);
    const waterTemperature = readNumber(mCurrent, "sea_surface_temperature", beach.id, issues);

    let weatherCondition = null;
    if (weatherCode !== null) {
      weatherCondition = weatherCodeToCondition(weatherCode);
      if (weatherCondition === null) {
        issues.push(`unrecognised WMO weather_code ${weatherCode}`);
        logWarn(
          `${beach.id}: unrecognised WMO weather_code ${weatherCode} – weatherCondition left null`
        );
      }
    }

    if (issues.length > 0) beachesWithIssues += 1;

    const extras = buildExtras(forecast[i], marine[i], beach.id);

    next.set(beach.id, {
      airTemperature: airTemperature === null ? null : Math.round(airTemperature),
      waterTemperature: waterTemperature === null ? null : Math.round(waterTemperature),
      windSpeed: windSpeed === null ? null : Math.round(windSpeed),
      uvIndex: uvIndex === null ? null : Math.round(uvIndex * 10) / 10,
      weatherCondition,
      observedAt: (fCurrent && fCurrent.time) || null,
      issues,
      extras,
    });
  });

  snapshot = next;
  fetchedAt = new Date();
  lastSuccessAt = fetchedAt;
  lastError = null;
  consecutiveFailures = 0;
  rateLimitedUntil = 0;
  rateLimitStreak = 0;
  saveCache();

  const ms = Date.now() - startedAt;
  logInfo(
    `refreshed ${beaches.length} beaches from Open-Meteo in ${ms}ms` +
      (beachesWithIssues > 0
        ? ` – ${beachesWithIssues} beach(es) had incomplete data (see warnings above)`
        : "")
  );
}

/**
 * Runs a refresh. Never throws – a failure is logged loudly and recorded in
 * `lastError`, which /api/beaches reports back to the client.
 *
 * Order of preference for what users see:
 *   1. a fresh Open-Meteo snapshot (live)
 *   2. an Open-Meteo snapshot under 90 min old while a refresh fails (stale)
 *   3. the NWS backup forecast (fallback – fewer fields, clearly labelled)
 *   4. nothing (unavailable)
 */
async function refresh() {
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      if (Date.now() < rateLimitedUntil) {
        const mins = Math.ceil((rateLimitedUntil - Date.now()) / 60000);
        logInfo(`Open-Meteo rate-limited – skipping it for another ${mins} min`);
        await tryMirror();
        scheduleRetry(MIRROR_RETRY_MINUTES);
      } else {
        await refreshNow();
        usingMirror = false;
      }
    } catch (err) {
      consecutiveFailures += 1;
      lastError = {
        message: err.message,
        at: new Date().toISOString(),
        consecutiveFailures,
      };
      logError(`live weather refresh FAILED (failure #${consecutiveFailures})`, err.message);

      if (err.status === 429) {
        rateLimitStreak += 1;
        const mins = Math.min(
          RATE_LIMIT_BASE_MINUTES * 2 ** (rateLimitStreak - 1),
          RATE_LIMIT_MAX_MINUTES
        );
        rateLimitedUntil = Date.now() + mins * 60 * 1000;
        logError(
          `Open-Meteo rate limit hit (HTTP 429) – pausing Open-Meteo for ${mins} min. ` +
            "On shared hosts this quota is shared with other apps on the same IP."
        );
        saveCache();
        await tryMirror();
        scheduleRetry(MIRROR_RETRY_MINUTES);
      } else {
        // Any other failure: the mirror can still cover the gap.
        await tryMirror();
        scheduleRetry();
      }
    } finally {
      // Fill the gap with the NWS backup whenever Open-Meteo can't give us
      // fresh data. Refreshed at most every 30 min.
      if (!openMeteoIsFresh() && nwsBackup.ageMs() > 30 * 60 * 1000) {
        await nwsBackup.refresh();
      }
      inFlight = null;
    }
  })();

  return inFlight;
}

/**
 * Queues a single early retry after a NON-rate-limit failure. Only relevant
 * when the periodic refresh is running (i.e. inside the server).
 */
function scheduleRetry(minutes = RETRY_MINUTES) {
  if (!refreshTimer || retryTimer) return;
  logInfo(`retrying in ${minutes} min`);
  retryTimer = setTimeout(
    () => {
      retryTimer = null;
      refresh();
    },
    minutes * 60 * 1000
  );
  if (retryTimer.unref) retryTimer.unref();
}

// --- public API -------------------------------------------------------------

/** Resolves once the first refresh attempt has settled (successfully or not). */
function ensureReady() {
  if (!readyPromise) {
    const cachedAge = loadCache();
    if (cachedAge !== null && cachedAge < REFRESH_MINUTES * 60 * 1000) {
      // Recent enough: serve it and refresh when it would have been due.
      readyPromise = Promise.resolve();
      firstRefreshTimer = setTimeout(refresh, REFRESH_MINUTES * 60 * 1000 - cachedAge);
      if (firstRefreshTimer.unref) firstRefreshTimer.unref();
    } else {
      readyPromise = refresh();
    }
  }
  return readyPromise;
}

function start() {
  ensureReady();
  if (!refreshTimer) {
    refreshTimer = setInterval(refresh, REFRESH_MINUTES * 60 * 1000);
    if (refreshTimer.unref) refreshTimer.unref();
    logInfo(
      `live data enabled – refreshing every ${REFRESH_MINUTES} min (request timeout ${REQUEST_TIMEOUT_MS}ms)`
    );
  }
}

function stop() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (firstRefreshTimer) {
    clearTimeout(firstRefreshTimer);
    firstRefreshTimer = null;
  }
}

/**
 * Overall pipeline health. Never "unavailable" to users any more:
 *   "live"     fresh Open-Meteo
 *   "stale"    Open-Meteo reading kept while refreshes fail (age is reported)
 *   "fallback" NWS backup forecast
 *   "typical"  nothing live or cached – monthly typical values, clearly labelled
 */
function getStatus() {
  const ageMs = fetchedAt ? Date.now() - fetchedAt.getTime() : null;
  let status;
  if (openMeteoIsFresh()) {
    status = lastError ? "stale" : "live";
  } else if (nwsBackup.hasData()) {
    status = "fallback";
  } else if (snapshot && ageMs <= LAST_KNOWN_MAX_MS) {
    status = "stale";
  } else {
    status = "typical";
  }

  return {
    status,
    source: "Open-Meteo",
    // Free tier is non-commercial, ~10k calls/day. A paid plan is required
    // before commercial launch – see the file header.
    licence: "Open-Meteo free tier (non-commercial use)",
    fetchedAt: fetchedAt ? fetchedAt.toISOString() : null,
    lastSuccessAt: lastSuccessAt ? lastSuccessAt.toISOString() : null,
    ageMinutes: ageMs === null ? null : Math.round(ageMs / 60000),
    refreshIntervalMinutes: REFRESH_MINUTES,
    liveFields: ["airTemperature", "waterTemperature", "windSpeed", "uvIndex", "weatherCondition"],
    liveExtras: [
      "sunrise",
      "sunset",
      "uvIndexMax",
      "waveHeightFt",
      "wavePeriodSeconds",
      "rainOutlook",
      "tides",
    ],
    demoFields: ["redTideStatus"],
    error: lastError,
    rateLimitedUntil:
      rateLimitedUntil > Date.now() ? new Date(rateLimitedUntil).toISOString() : null,
    via: openMeteoIsFresh() && usingMirror ? "github-mirror" : "direct",
    backup: status === "fallback" ? nwsBackup.getStatus() : null,
    typicalMonth: status === "typical" ? typicalFor().month : null,
  };
}

/**
 * Live conditions for one beach, or null if the pipeline has never succeeded.
 * The returned object may still contain nulls for individual fields; those are
 * accompanied by `issues` describing exactly what the upstream API withheld.
 */
function getConditions(beachId) {
  // 1. Fresh Open-Meteo (or under 90 min old while a refresh is failing).
  if (openMeteoIsFresh()) {
    const c = snapshot.get(beachId);
    if (c) return { source: "open-meteo", ...c };
  }
  // 2. The NWS backup: current, but fewer fields.
  const backup = nwsBackup.getConditions(beachId);
  if (backup) return backup;
  // 3. The last Open-Meteo reading we had, up to a week old, with its age.
  if (snapshot && snapshotAgeMs() <= LAST_KNOWN_MAX_MS) {
    const c = snapshot.get(beachId);
    if (c) {
      return {
        ...c,
        source: "last-known",
        ageMinutes: Math.round(snapshotAgeMs() / 60000),
        fetchedAt: fetchedAt.toISOString(),
      };
    }
  }
  // 4. Last resort: typical values for this month. Never presented as today's weather.
  const t = typicalFor();
  return {
    source: "typical",
    typicalMonth: t.month,
    airTemperature: t.airTemperature,
    waterTemperature: t.waterTemperature,
    windSpeed: t.windSpeed,
    uvIndex: t.uvIndex,
    weatherCondition: null,
    observedAt: null,
    issues: [`No live or cached weather – showing typical ${t.month} values`],
    extras: null,
  };
}

module.exports = {
  start,
  stop,
  refresh,
  ensureReady,
  getStatus,
  getConditions,
  weatherCodeToCondition,
  // exported for tests
  findTideExtremes,
  localToIso,
  rainOutlook,
};
