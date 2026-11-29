const express = require("express");
const router = express.Router();
const beaches = require("../data/beaches");
const { calculateBeachScore } = require("../utils/beachScore");
const weatherService = require("../services/weatherService");
const alertsService = require("../services/alertsService");
const redTideService = require("../services/redTideService");

// The first red tide fetch after boot may be slow; never hold a page for it.
const RED_TIDE_WAIT_MS = 4000;
function redTideReady() {
  return Promise.race([
    redTideService.ensureReady(),
    new Promise((resolve) => setTimeout(resolve, RED_TIDE_WAIT_MS).unref()),
  ]);
}
const { officialSourcesFor } = require("../data/officialSources");
const { amenitiesFor } = require("../data/beachAmenities");
const { buildTimeline } = require("../utils/beachDayTimeline");

const RIP_LABEL = {
  alert: null, // filled with the risk itself ("High" / "Moderate")
  "no-alert": "No NWS warning",
  unavailable: "Unavailable",
};

function formatAge(minutes) {
  if (minutes < 90) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hours`;
  return `${Math.round(hours / 24)} days`;
}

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
    timeline: buildTimeline(extras.hours, {
      sunrise: extras.sunrise,
      sunset: extras.sunset,
      now,
    }),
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
 * Missing live values stay null – they are never replaced with a default or a
 * previous demo number. Whatever is missing is reported on the beach itself via
 * `dataStatus` / `liveDataError` / `liveDataIssues`, and again at the top level
 * in `meta.liveData`.
 */
function enrichBeach(beach, now = new Date()) {
  const live = weatherService.getConditions(beach.id);
  const nws = alertsService.getBeachAlerts(beach.id);
  const redTide = redTideService.getBeachRedTide(beach.id);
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
    // Live from FWC samples: None | Low | Medium | High, or null when there is
    // no recent sample nearby or the feed is down (never a guessed "None").
    redTideStatus: redTide.scoreStatus,
    waveHeightFt: today ? today.waveHeightFt : null,
    rainChanceRestOfDay: today ? today.rainOutlook.maxChanceRestOfDay : null,
  };
  // Typical monthly values are shown to users but never scored as if they
  // were today's weather: the scorer sees nulls, so the score reads "–".
  const isTypical = live && live.source === "typical";
  const isNws = live && live.source === "nws";
  const scoringInput = isTypical
    ? {
        ...merged,
        airTemperature: null,
        waterTemperature: null,
        windSpeed: null,
        uvIndex: null,
        weatherCondition: null,
      }
    : { ...merged, uvNotProvided: isNws };
  const scored = calculateBeachScore(scoringInput);
  const { parkingDifficulty, heatRisk, missingLiveInputs } = scored;
  let { score, label, explanation } = scored;
  const warnings = [...scored.warnings];
  const positives = scored.positives;

  const isLastKnown = live && live.source === "last-known";
  const ageText = isLastKnown ? formatAge(live.ageMinutes) : null;
  if (isLastKnown) {
    // Old weather can still be useful, but never as a confident "Go".
    warnings.unshift(
      `Based on the last weather reading, ${ageText} old – conditions may have changed.`
    );
    if (label === "Go") {
      label = "Caution";
      explanation = `Looked good ${ageText} ago, but the weather feed hasn't updated since. Check a current forecast before going.`;
    }
  }
  if (isTypical) {
    warnings.shift(); // drop the generic "live weather unavailable" line; the one below is clearer
    warnings.unshift(
      `Live weather is temporarily unavailable. The numbers shown are typical for ${live.typicalMonth}, not today.`
    );
  }

  const missingFields = LIVE_FIELDS.filter((f) => conditions[f] === null);

  let dataStatus;
  let liveDataError = null;
  if (isTypical) {
    dataStatus = "typical";
    liveDataError =
      `Live weather is temporarily unavailable. Showing typical ${live.typicalMonth} values ` +
      "for this coast – not today's conditions.";
  } else if (isLastKnown) {
    dataStatus = "last-known";
    liveDataError = `Weather feed is paused. Showing the last reading, from ${ageText} ago.`;
  } else if (live && live.source === "nws") {
    // Backup source: real, but fewer fields. Say exactly what is missing.
    // Real, current data – just from a different source with fewer fields.
    dataStatus = "backup-weather";
    liveDataError =
      "Weather is live from the National Weather Service right now. It doesn't include UV, " +
      "water temperature, waves or tides, so those show “–” for now.";
  } else if (!live) {
    dataStatus = "unavailable";
    liveDataError = "Live weather data could not be retrieved from Open-Meteo.";
  } else if (missingFields.length > 0) {
    dataStatus = "degraded";
    liveDataError = `Open-Meteo did not return: ${missingFields.join(", ")}.`;
  } else {
    dataStatus = "live-weather";
  }

  return {
    ...merged,
    dataStatus,
    liveDataError,
    liveDataIssues: live ? live.issues : [],
    conditionsObservedAt: live ? live.observedAt : null,
    weatherSource: live ? live.source : null,
    weatherAgeMinutes: isLastKnown ? live.ageMinutes : null,
    typicalMonth: isTypical ? live.typicalMonth : null,
    today,
    ripCurrent: {
      ...nws.ripCurrent,
      label: RIP_LABEL[nws.ripCurrent.status] || nws.ripCurrent.risk,
      source: "National Weather Service",
      checkedAt: nws.fetchedAt,
      feedStatus: nws.status,
    },
    alertsStatus: nws.status,
    redTide: {
      ...redTide,
      source: "FWC Fish and Wildlife Research Institute",
      sourceUrl: "https://myfwc.com/research/redtide/statewide/",
    },
    officialSources: officialSourcesFor(beach),
    amenities: amenitiesFor(beach.id),
    beachScore: score,
    status: label,
    parkingDifficulty,
    heatRisk,
    recommendation: { score, label, explanation, warnings, positives, missingLiveInputs },
  };
}

// Browsers may reuse a beach response for a minute (and show it while
// refreshing for 5 more), so moving between pages does not wait on the server.
// Errors are never cached: the header is only set on success.
const CACHE_CONTROL = "public, max-age=60, stale-while-revalidate=300";

// GET /api/beaches
router.get("/", async (req, res, next) => {
  try {
    // Waits only for the very first refresh attempt after boot; afterwards this
    // resolves immediately and the cached snapshot is served.
    await Promise.all([weatherService.ensureReady(), alertsService.ensureReady(), redTideReady()]);
    const now = new Date();
    const enriched = beaches.map((b) => enrichBeach(b, now));
    res.set("Cache-Control", CACHE_CONTROL);
    res.json({
      success: true,
      data: enriched,
      meta: {
        liveData: weatherService.getStatus(),
        alertsData: alertsService.getStatus(),
        redTideData: redTideService.getStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/beaches/:id
router.get("/:id", async (req, res, next) => {
  try {
    await Promise.all([weatherService.ensureReady(), alertsService.ensureReady(), redTideReady()]);
    const beach = beaches.find((b) => b.id === req.params.id);
    if (!beach) {
      return res.status(404).json({ success: false, message: "Beach not found" });
    }
    res.set("Cache-Control", CACHE_CONTROL);
    res.json({
      success: true,
      data: enrichBeach(beach),
      meta: {
        liveData: weatherService.getStatus(),
        alertsData: alertsService.getStatus(),
        redTideData: redTideService.getStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
