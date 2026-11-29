const express = require("express");
const router = express.Router();
const beaches = require("../data/beaches");
const { calculateBeachScore } = require("../utils/beachScore");
const weatherService = require("../services/weatherService");
const alertsService = require("../services/alertsService");
const { officialSourcesFor } = require("../data/officialSources");

const RIP_LABEL = {
  alert: null, // filled with the risk itself ("High" / "Moderate")
  "no-alert": "No NWS warning",
  unavailable: "Unavailable",
};

/** Builds the "today at the beach" block from Open-Meteo extras, relative to now. */
function buildToday(live, now) {
  const extras = live && live.extras;
  if (!extras) return null;
  const nowMs = now.getTime();
  const upcomingTides = extras.tides.filter((t) => Date.parse(t.at) > nowMs);
  return {
    sunrise: extras.sunrise,
    sunset: extras.sunset,
    uvIndexMax: extras.uvIndexMax,
    waveHeightFt: extras.waveHeightFt,
    wavePeriodSeconds: extras.wavePeriodSeconds,
    rainChanceMaxToday: extras.rainChanceMaxToday,
    rainOutlook: weatherService.rainOutlook(extras.rainHours, now),
    nextHighTide: upcomingTides.find((t) => t.type === "high") || null,
    nextLowTide: upcomingTides.find((t) => t.type === "low") || null,
    tides: upcomingTides.slice(0, 4),
    missing: extras.missing,
  };
}

const LIVE_FIELDS = [
  "airTemperature",
  "waterTemperature",
  "windSpeed",
  "uvIndex",
  "weatherCondition",
];

/**
 * Merges live Open-Meteo conditions into a static beach record and scores it.
 *
 * Missing live values stay null — they are never replaced with a default or a
 * previous demo number. Whatever is missing is reported on the beach itself via
 * `dataStatus` / `liveDataError` / `liveDataIssues`, and again at the top level
 * in `meta.liveData`.
 */
function enrichBeach(beach, now = new Date()) {
  const live = weatherService.getConditions(beach.id);
  const nws = alertsService.getBeachAlerts(beach.id);
  const today = buildToday(live, now);

  const conditions = {};
  for (const field of LIVE_FIELDS) {
    conditions[field] = live ? live[field] : null;
  }

  const merged = {
    ...beach,
    ...conditions,
    ripCurrentRisk: nws.ripCurrent.risk,
    ripCurrentStatus: nws.ripCurrent.status,
    alerts: nws.alerts,
    waveHeightFt: today ? today.waveHeightFt : null,
    rainChanceRestOfDay: today ? today.rainOutlook.maxChanceRestOfDay : null,
  };
  const {
    score,
    label,
    explanation,
    warnings,
    positives,
    parkingDifficulty,
    heatRisk,
    missingLiveInputs,
  } = calculateBeachScore(merged);

  const missingFields = LIVE_FIELDS.filter((f) => conditions[f] === null);

  let dataStatus;
  let liveDataError = null;
  if (live && live.source === "nws") {
    // Backup source: real, but fewer fields. Say exactly what is missing.
    dataStatus = "backup-weather";
    liveDataError =
      "Main weather feed (Open-Meteo) is temporarily unavailable, so this beach is using the " +
      "National Weather Service forecast. UV, water temperature, waves and tides are not available from it.";
  } else if (!live) {
    dataStatus = "unavailable";
    liveDataError = "Live weather data could not be retrieved from Open-Meteo.";
  } else if (missingFields.length > 0) {
    dataStatus = "degraded";
    liveDataError = `Open-Meteo did not return: ${missingFields.join(", ")}.`;
  } else {
    // Weather is live; red tide is still demo.
    dataStatus = "live-weather";
  }

  return {
    ...merged,
    dataStatus,
    liveDataError,
    liveDataIssues: live ? live.issues : [],
    conditionsObservedAt: live ? live.observedAt : null,
    today,
    ripCurrent: {
      ...nws.ripCurrent,
      label: RIP_LABEL[nws.ripCurrent.status] || nws.ripCurrent.risk,
      source: "National Weather Service",
      checkedAt: nws.fetchedAt,
      feedStatus: nws.status,
    },
    alertsStatus: nws.status,
    officialSources: officialSourcesFor(beach),
    beachScore: score,
    status: label,
    parkingDifficulty,
    heatRisk,
    recommendation: { score, label, explanation, warnings, positives, missingLiveInputs },
  };
}

// GET /api/beaches
router.get("/", async (req, res, next) => {
  try {
    // Waits only for the very first refresh attempt after boot; afterwards this
    // resolves immediately and the cached snapshot is served.
    await Promise.all([weatherService.ensureReady(), alertsService.ensureReady()]);
    const now = new Date();
    const enriched = beaches.map((b) => enrichBeach(b, now));
    res.json({
      success: true,
      data: enriched,
      meta: { liveData: weatherService.getStatus(), alertsData: alertsService.getStatus() },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/beaches/:id
router.get("/:id", async (req, res, next) => {
  try {
    await Promise.all([weatherService.ensureReady(), alertsService.ensureReady()]);
    const beach = beaches.find((b) => b.id === req.params.id);
    if (!beach) {
      return res.status(404).json({ success: false, message: "Beach not found" });
    }
    res.json({
      success: true,
      data: enrichBeach(beach),
      meta: { liveData: weatherService.getStatus(), alertsData: alertsService.getStatus() },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
