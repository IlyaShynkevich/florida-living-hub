/**
 * Live red tide service – Florida Fish and Wildlife Conservation Commission
 * (FWC / FWRI) harmful algal bloom sampling data.
 *
 * Source: FWC's public ArcGIS layer of Karenia brevis (red tide) samples,
 *   https://gis.myfwc.com/mapping/rest/services/Open_Data/Recent_Harmful_Algal_Bloom__HAB__Events_2024_present/MapServer/7
 * Free, no key, Florida state public data. The same samples drive FWC's
 * official "Red Tide Current Status" map. Attribution: "Red tide data: FWC
 * Fish and Wildlife Research Institute".
 *
 * One request per refresh: every sample from the last 14 days inside a box
 * around our beaches. Refreshed every 3 hours. FWC's own status map uses 8
 * days, but the public layer can lag about a week behind (on 2026-11-29 the
 * newest sample was from 2026-11-18), so 8 days would often show nothing. The
 * sample date is always returned and shown, so an older reading is never
 * passed off as today's.
 *
 * For each beach we look at sampling sites within 8 km (5 miles) and take the
 * MOST RECENT sample at each site. The beach gets the highest level among
 * those sites. Levels use FWC's own cell-count categories (cells per liter).
 *
 * HONESTY RULE: no sample nearby does NOT mean "no red tide". It means FWC did
 * not sample close to this beach in the last 14 days; the API says exactly that
 * ("no-recent-sample") and redTideStatus stays null. A failed fetch reports
 * "unavailable". Nothing is ever filled in with a default.
 */

const beaches = require("../data/beaches");

const LAYER_URL =
  process.env.RED_TIDE_URL ||
  "https://gis.myfwc.com/mapping/rest/services/Open_Data/Recent_Harmful_Algal_Bloom__HAB__Events_2024_present/MapServer/7/query";
const REFRESH_MINUTES = Number(process.env.RED_TIDE_REFRESH_MINUTES || 180);
const REQUEST_TIMEOUT_MS = Number(process.env.RED_TIDE_TIMEOUT_MS || 20000);
const WINDOW_DAYS = 14;
const RADIUS_KM = 8;
// Past this age the whole red tide feed is reported stale (missed refreshes).
const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

/**
 * FWC abundance categories (cells/L), from the layer's own legend.
 * `score` maps each level onto the beach score's None/Low/Medium/High scale.
 */
const LEVELS = [
  { max: 1000, level: "not-present", label: "Not present", score: "None" },
  { max: 10000, level: "very-low", label: "Very low", score: "Low" },
  { max: 100000, level: "low", label: "Low", score: "Medium" },
  { max: 1000000, level: "medium", label: "Medium", score: "High" },
  { max: Infinity, level: "high", label: "High", score: "High" },
];
const RANK = Object.fromEntries(LEVELS.map((l, i) => [l.level, i]));

function levelFor(count) {
  return LEVELS.find((l) => count <= l.max);
}

// --- module state -----------------------------------------------------------

let samples = null; // normalized samples from the last good fetch
let fetchedAt = null;
let lastError = null;
let refreshTimer = null;
let readyPromise = null;
let inFlight = null;

function logWarn(message) {
  console.warn(`[red-tide] WARNING ${message}`);
}
function logInfo(message) {
  console.log(`[red-tide] ${message}`);
}

// --- helpers ----------------------------------------------------------------

function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** A box around every beach, padded by the search radius. */
function searchBox() {
  const pad = 0.15; // degrees, a bit more than 8 km
  const lats = beaches.map((b) => b.latitude);
  const lons = beaches.map((b) => b.longitude);
  return {
    xmin: Math.min(...lons) - pad,
    ymin: Math.min(...lats) - pad,
    xmax: Math.max(...lons) + pad,
    ymax: Math.max(...lats) + pad,
  };
}

function buildQueryUrl(now = new Date()) {
  const since = new Date(now.getTime() - WINDOW_DAYS * 24 * 3600 * 1000);
  const day = since.toISOString().slice(0, 10);
  const qs = new URLSearchParams({
    where: `SAMPLE_DATE >= DATE '${day}'`,
    geometry: JSON.stringify({ ...searchBox(), spatialReference: { wkid: 4326 } }),
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "SAMPLE_DATE,LOCATION,COUNT_,LATITUDE,LONGITUDE",
    returnGeometry: "false",
    orderByFields: "SAMPLE_DATE DESC",
    resultRecordCount: "2000",
    f: "json",
  });
  return `${LAYER_URL}?${qs.toString()}`;
}

/** ArcGIS JSON -> [{ at, location, count, lat, lon }]. Bad rows are skipped and logged. */
function normalize(json) {
  if (!json || json.error) {
    const msg = json && json.error ? json.error.message || "error" : "empty response";
    throw new Error(`FWC red tide layer returned an error: ${msg}`);
  }
  if (!Array.isArray(json.features)) {
    throw new Error("FWC red tide layer returned no `features` array");
  }
  let skipped = 0;
  const rows = [];
  for (const f of json.features) {
    const a = (f && f.attributes) || {};
    const at = typeof a.SAMPLE_DATE === "number" ? new Date(a.SAMPLE_DATE) : null;
    const ok =
      at &&
      Number.isFinite(at.getTime()) &&
      typeof a.COUNT_ === "number" &&
      a.COUNT_ >= 0 &&
      typeof a.LATITUDE === "number" &&
      typeof a.LONGITUDE === "number";
    if (!ok) {
      skipped += 1;
      continue;
    }
    rows.push({
      at: at.toISOString(),
      location: typeof a.LOCATION === "string" ? a.LOCATION.trim() : null,
      count: a.COUNT_,
      lat: a.LATITUDE,
      lon: a.LONGITUDE,
    });
  }
  if (skipped) logWarn(`skipped ${skipped} sample(s) with missing date, count or position`);
  return rows;
}

/**
 * Red tide reading for one point from a list of samples (pure, for tests).
 * Returns { status, level, label, scoreStatus, maxCellsPerLiter, sampledAt,
 *           sites, nearestKm, location }.
 */
function readingFor(lat, lon, rows) {
  const near = rows
    .map((r) => ({ ...r, km: distanceKm(lat, lon, r.lat, r.lon) }))
    .filter((r) => r.km <= RADIUS_KM);
  if (near.length === 0) {
    return {
      status: "no-recent-sample",
      level: null,
      label: "No recent sample nearby",
      scoreStatus: null,
      maxCellsPerLiter: null,
      sampledAt: null,
      sampledOn: null,
      sites: 0,
      nearestKm: null,
      location: null,
    };
  }
  // Latest sample per site (same position, rounded to ~100 m).
  const latest = new Map();
  for (const r of near) {
    const key = `${r.lat.toFixed(3)},${r.lon.toFixed(3)}`;
    const prev = latest.get(key);
    if (!prev || r.at > prev.at) latest.set(key, r);
  }
  const sites = [...latest.values()];
  let worst = null;
  for (const s of sites) {
    const lvl = levelFor(s.count);
    s.lvl = lvl;
    if (
      !worst ||
      RANK[lvl.level] > RANK[worst.lvl.level] ||
      (RANK[lvl.level] === RANK[worst.lvl.level] && s.at > worst.at)
    ) {
      worst = s;
    }
  }
  return {
    status: "sampled",
    level: worst.lvl.level,
    label: worst.lvl.label,
    scoreStatus: worst.lvl.score,
    maxCellsPerLiter: worst.count,
    sampledAt: worst.at,
    // FWC stores the sample DATE (midnight UTC). Show this, not a local time,
    // or US time zones would turn Nov 16 into Nov 15.
    sampledOn: worst.at.slice(0, 10),
    sites: sites.length,
    nearestKm: Math.round(Math.min(...sites.map((s) => s.km)) * 10) / 10,
    location: worst.location,
  };
}

// --- the refresh ------------------------------------------------------------

async function refreshNow() {
  let res;
  try {
    res = await fetch(buildQueryUrl(), { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (err) {
    throw new Error(`FWC red tide request failed (${err.name}: ${err.message})`);
  }
  if (!res.ok) throw new Error(`FWC red tide layer returned HTTP ${res.status}`);
  let json;
  try {
    json = await res.json();
  } catch (err) {
    throw new Error(`FWC red tide layer returned a non-JSON body (${err.message})`);
  }
  samples = normalize(json);
  fetchedAt = new Date();
  lastError = null;
  logInfo(`loaded ${samples.length} FWC sample(s) from the last ${WINDOW_DAYS} days`);
}

async function refresh() {
  if (inFlight) return inFlight;
  inFlight = refreshNow()
    .catch((err) => {
      lastError = { message: err.message, at: new Date().toISOString() };
      logWarn(err.message);
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

// --- public API -------------------------------------------------------------

function ensureReady() {
  if (!readyPromise) readyPromise = refresh();
  return readyPromise;
}

function start() {
  ensureReady();
  if (!refreshTimer) {
    refreshTimer = setInterval(refresh, REFRESH_MINUTES * 60 * 1000);
    if (refreshTimer.unref) refreshTimer.unref();
    logInfo(`FWC red tide enabled – refreshing every ${REFRESH_MINUTES} min`);
  }
}

function stop() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

/** Red tide block for one beach, always with a status – never a guessed level. */
function getBeachRedTide(beachId) {
  const beach = beaches.find((b) => b.id === beachId);
  if (!beach || !samples) {
    return {
      status: "unavailable",
      level: null,
      label: "Red tide data unavailable",
      scoreStatus: null,
      maxCellsPerLiter: null,
      sampledAt: null,
      sampledOn: null,
      sites: 0,
      nearestKm: null,
      location: null,
      fetchedAt: null,
    };
  }
  return {
    ...readingFor(beach.latitude, beach.longitude, samples),
    fetchedAt: fetchedAt.toISOString(),
  };
}

function getStatus() {
  let status;
  if (!samples) status = "unavailable";
  else if (lastError || Date.now() - fetchedAt.getTime() > STALE_AFTER_MS) status = "stale";
  else status = "live";
  return {
    status,
    source: "FWC Fish and Wildlife Research Institute – Karenia brevis samples",
    sourceUrl: "https://myfwc.com/research/redtide/statewide/",
    windowDays: WINDOW_DAYS,
    radiusKm: RADIUS_KM,
    fetchedAt: fetchedAt ? fetchedAt.toISOString() : null,
    samples: samples ? samples.length : 0,
    error: lastError,
  };
}

/** Test helper: forget everything. */
function reset() {
  stop();
  samples = null;
  fetchedAt = null;
  lastError = null;
  readyPromise = null;
  inFlight = null;
}

module.exports = {
  start,
  stop,
  refresh,
  ensureReady,
  getBeachRedTide,
  getStatus,
  // exported for tests
  readingFor,
  levelFor,
  normalize,
  buildQueryUrl,
  reset,
  LAYER_URL,
};
