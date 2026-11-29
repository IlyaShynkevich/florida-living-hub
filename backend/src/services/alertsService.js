/**
 * Live NWS alerts service — National Weather Service (api.weather.gov).
 *
 * Free, no API key, US-government public data (no licence restrictions, fine
 * for commercial use). NWS asks every client to send a User-Agent that
 * identifies the app and a contact; set NWS_USER_AGENT in the environment, e.g.
 *   NWS_USER_AGENT="FloridaLivingHub/1.0 (you@example.com)"
 *
 * For each beach we ask "which alerts are active at this exact point?":
 *   GET https://api.weather.gov/alerts/active?point=<lat>,<lon>&status=actual
 * That is 17 small requests per refresh, every 15 minutes by default.
 *
 * What it gives users:
 *   - REAL rip current information. NWS issues a "Rip Current Statement" when
 *     the risk is high, and a "Beach Hazards Statement" for dangerous surf / rip
 *     currents. This replaces the old hardcoded demo values.
 *   - Every other active warning for the beach: thunderstorms, tropical storms,
 *     hurricanes, coastal floods, heat, fog, marine warnings, ...
 *
 * HONESTY RULE: no alert does NOT mean "low rip current risk". It means NWS has
 * not issued a statement. The API reports that as ripCurrent.status = "no-alert"
 * and the UI says exactly that — it never claims "Low".
 *
 * ERROR POLICY mirrors weatherService.js: failures are logged with an [alerts]
 * tag, kept per beach, and surfaced via meta.alertsData. A beach whose alerts
 * could not be fetched reports "unavailable" — never an empty, reassuring list.
 */

const beaches = require("../data/beaches");

const ALERTS_URL = "https://api.weather.gov/alerts/active";
const USER_AGENT =
  process.env.NWS_USER_AGENT || "FloridaLivingHub/1.0 (github.com/IlyaShynkevich/florida-living-hub)";
const REFRESH_MINUTES = Number(process.env.ALERTS_REFRESH_MINUTES || 15);
const REQUEST_TIMEOUT_MS = Number(process.env.ALERTS_TIMEOUT_MS || 15000);
const CONCURRENCY = 4;
// Alerts change fast. Past this age a beach's alert list is reported stale.
const STALE_AFTER_MINUTES = 45;
const STALE_AFTER_MS = STALE_AFTER_MINUTES * 60 * 1000;

if (REFRESH_MINUTES >= STALE_AFTER_MINUTES) {
  throw new Error(
    `ALERTS_REFRESH_MINUTES (${REFRESH_MINUTES}) must be below the ${STALE_AFTER_MINUTES}-minute staleness threshold`
  );
}

// --- module state -----------------------------------------------------------

/** beachId -> { alerts: [], fetchedAt: Date } for the last SUCCESSFUL fetch */
const byBeach = new Map();
/** beachId -> { message, at } for the last FAILED fetch (cleared on success) */
const errors = new Map();
let lastRunAt = null;
let refreshTimer = null;
let readyPromise = null;
let inFlight = null;

function logError(message) {
  console.error(`[alerts] ERROR ${message}`);
}
function logInfo(message) {
  console.log(`[alerts] ${message}`);
}

// --- helpers ----------------------------------------------------------------

function trimText(text, max) {
  if (typeof text !== "string") return null;
  const clean = text.replace(/\s+\n/g, "\n").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** Keeps only the alert fields the UI needs. */
function normalizeAlert(feature) {
  const p = (feature && feature.properties) || {};
  return {
    id: p.id || (feature && feature.id) || null,
    event: p.event || "Weather alert",
    headline: p.headline || null,
    severity: p.severity || "Unknown", // Extreme | Severe | Moderate | Minor | Unknown
    urgency: p.urgency || "Unknown",
    starts: p.onset || p.effective || null,
    ends: p.ends || p.expires || null,
    sender: p.senderName || "National Weather Service",
    description: trimText(p.description, 1200),
    instruction: trimText(p.instruction, 600),
  };
}

const RIP_RE = /rip current/i;
const HIGH_RIP_RE = /high (risk of )?rip current|rip current risk[^.]{0,20}high|dangerous rip current/i;

/** Is this alert about rip currents / surf rather than general weather? */
function isBeachHazardAlert(alert) {
  return alert.event === "Rip Current Statement" || alert.event === "Beach Hazards Statement";
}

/**
 * Turns a beach's active alerts into a rip current reading.
 *   status "alert"    -> NWS has an active rip current / beach hazards statement
 *   status "no-alert" -> alerts were checked and nothing rip-related is active
 */
function deriveRipCurrent(alerts) {
  const text = (a) => `${a.headline || ""}\n${a.description || ""}`;
  const ripAlerts = alerts.filter(
    (a) => a.event === "Rip Current Statement" || (a.event === "Beach Hazards Statement" && RIP_RE.test(text(a)))
  );
  if (ripAlerts.length === 0) {
    return { status: "no-alert", risk: null, alertEvent: null, until: null };
  }
  // A Rip Current Statement is only issued for HIGH risk. A Beach Hazards
  // Statement counts as high when its text says so, otherwise moderate.
  const high = ripAlerts.find((a) => a.event === "Rip Current Statement" || HIGH_RIP_RE.test(text(a)));
  const chosen = high || ripAlerts[0];
  return {
    status: "alert",
    risk: high ? "High" : "Moderate",
    alertEvent: chosen.event,
    until: chosen.ends,
  };
}

async function fetchAlertsFor(beach) {
  const qs = new URLSearchParams({
    point: `${beach.latitude},${beach.longitude}`,
    status: "actual",
  });
  const url = `${ALERTS_URL}?${qs.toString()}`;

  let res;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/geo+json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    const kind =
      err.name === "TimeoutError" || err.name === "AbortError"
        ? `timed out after ${REQUEST_TIMEOUT_MS}ms`
        : `request failed (${err.name}: ${err.message})`;
    throw new Error(`NWS alerts API ${kind}`);
  }
  if (!res.ok) {
    let body = "";
    try {
      body = (await res.text()).slice(0, 300);
    } catch {
      body = "<unreadable body>";
    }
    throw new Error(`NWS alerts API returned HTTP ${res.status} :: ${body}`);
  }
  let json;
  try {
    json = await res.json();
  } catch (err) {
    throw new Error(`NWS alerts API returned a non-JSON body (${err.message})`);
  }
  if (!json || !Array.isArray(json.features)) {
    throw new Error("NWS alerts API returned no `features` array");
  }
  return json.features.map(normalizeAlert);
}

// --- the refresh ------------------------------------------------------------

async function refreshNow() {
  const queue = [...beaches];
  let failures = 0;

  async function worker() {
    while (queue.length > 0) {
      const beach = queue.shift();
      try {
        const alerts = await fetchAlertsFor(beach);
        byBeach.set(beach.id, { alerts, fetchedAt: new Date() });
        errors.delete(beach.id);
      } catch (err) {
        failures += 1;
        errors.set(beach.id, { message: err.message, at: new Date().toISOString() });
        logError(`${beach.id}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  lastRunAt = new Date();

  const active = [...byBeach.values()].reduce((n, v) => n + v.alerts.length, 0);
  logInfo(
    `checked ${beaches.length} beaches — ${active} active alert(s)` +
      (failures > 0 ? `, ${failures} beach(es) FAILED (see errors above)` : "")
  );
}

async function refresh() {
  if (inFlight) return inFlight;
  inFlight = refreshNow()
    .catch((err) => logError(`refresh crashed: ${err.message}`))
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
    logInfo(`NWS alerts enabled — refreshing every ${REFRESH_MINUTES} min`);
  }
}

function stop() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

/**
 * Alerts + rip current reading for one beach.
 *   status "live"        -> fresh alert list (may be empty)
 *   status "stale"       -> last good list is older than 45 min or the latest fetch failed
 *   status "unavailable" -> never fetched successfully
 */
function getBeachAlerts(beachId) {
  const entry = byBeach.get(beachId);
  const error = errors.get(beachId) || null;
  if (!entry) {
    return {
      status: "unavailable",
      error,
      alerts: [],
      ripCurrent: { status: "unavailable", risk: null, alertEvent: null, until: null },
      fetchedAt: null,
    };
  }
  const tooOld = Date.now() - entry.fetchedAt.getTime() > STALE_AFTER_MS;
  return {
    status: error || tooOld ? "stale" : "live",
    error,
    alerts: entry.alerts,
    ripCurrent: deriveRipCurrent(entry.alerts),
    fetchedAt: entry.fetchedAt.toISOString(),
  };
}

function getStatus() {
  const failing = [...errors.keys()];
  const fetched = byBeach.size;
  let status;
  if (fetched === 0) status = "unavailable";
  else if (failing.length > 0 || (lastRunAt && Date.now() - lastRunAt.getTime() > STALE_AFTER_MS)) status = "stale";
  else status = "live";
  return {
    status,
    source: "National Weather Service (api.weather.gov)",
    licence: "US government public data — free, commercial use allowed",
    lastRunAt: lastRunAt ? lastRunAt.toISOString() : null,
    refreshIntervalMinutes: REFRESH_MINUTES,
    beachesFetched: fetched,
    beachesFailing: failing,
  };
}

module.exports = {
  start,
  stop,
  refresh,
  ensureReady,
  getStatus,
  getBeachAlerts,
  // exported for tests
  deriveRipCurrent,
  normalizeAlert,
  isBeachHazardAlert,
};
