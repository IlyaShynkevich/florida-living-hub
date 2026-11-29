// Hour-by-hour beach day timeline: today's daylight hours, each rated
// great / ok / poor for a beach visit, plus the best upcoming stretch.
//
// Inputs are the hourly forecast rows the weather services already fetch
// (Open-Meteo, or the NWS backup). Nothing here is guessed: a missing value
// stays null and an hour with no usable values gets quality null.

const BEACH_TZ = "America/New_York";
const HOUR_MS = 3600 * 1000;
// Used only when sunrise/sunset are unknown (NWS backup has none).
const FALLBACK_FIRST_HOUR = 7;
const FALLBACK_LAST_HOUR = 19; // the 7 pm hour is the last one shown

function localHour(iso) {
  return Number(
    new Date(iso).toLocaleString("en-US", { timeZone: BEACH_TZ, hour: "numeric", hourCycle: "h23" })
  );
}

function isNum(v) {
  return typeof v === "number" && Number.isFinite(v);
}

/**
 * Rates one hour. Returns { quality, reasons } where quality is
 * "great" | "ok" | "poor" | null and reasons are short plain-English notes.
 */
function rateHour(h) {
  const known = [h.temp, h.wind, h.rain].some(isNum) || Boolean(h.sky);
  if (!known) return { quality: null, reasons: [] };

  const poor = [];
  const ok = [];
  if (h.sky === "Stormy") poor.push("Storms");
  else if (h.sky === "Rainy") poor.push("Rain");
  if (isNum(h.rain) && h.rain >= 50 && h.sky !== "Rainy" && h.sky !== "Stormy") {
    poor.push(`${h.rain}% rain`);
  } else if (isNum(h.rain) && h.rain >= 30 && h.rain < 50) ok.push(`${h.rain}% rain`);
  if (isNum(h.wind) && h.wind > 20) poor.push("Very windy");
  else if (isNum(h.wind) && h.wind > 14) ok.push("Breezy");
  if (isNum(h.uv) && h.uv >= 8) ok.push("Strong sun");
  if (isNum(h.temp) && h.temp >= 92) ok.push("Very hot");
  if (isNum(h.temp) && h.temp < 65) ok.push("Cool");

  if (poor.length) return { quality: "poor", reasons: [...poor, ...ok] };
  if (ok.length) return { quality: "ok", reasons: ok };
  return { quality: "great", reasons: [] };
}

/** Today's daylight hours from a list of hourly rows ({ at, ... }). */
function daylightHours(hours, sunrise, sunset) {
  const rise = Date.parse(sunrise);
  const set = Date.parse(sunset);
  if (Number.isFinite(rise) && Number.isFinite(set)) {
    // An hour counts if any part of it is in daylight.
    return hours.filter((h) => {
      const t = Date.parse(h.at);
      return t + HOUR_MS > rise && t < set;
    });
  }
  return hours.filter((h) => {
    const hour = localHour(h.at);
    return hour >= FALLBACK_FIRST_HOUR && hour <= FALLBACK_LAST_HOUR;
  });
}

const RANK = { great: 2, ok: 1 };

/** Longest run of consecutive upcoming hours at the best quality available. */
function bestWindow(rated) {
  const upcoming = rated.filter((h) => !h.past && RANK[h.quality]);
  if (!upcoming.length) return null;
  const target = Math.max(...upcoming.map((h) => RANK[h.quality]));
  let best = null;
  let run = null;
  for (const h of rated) {
    const good = !h.past && RANK[h.quality] === target;
    if (good) {
      run = run
        ? { ...run, end: h.at, length: run.length + 1 }
        : { start: h.at, end: h.at, length: 1 };
      if (!best || run.length > best.length) best = run;
    } else {
      run = null;
    }
  }
  return {
    start: best.start,
    end: new Date(Date.parse(best.end) + HOUR_MS).toISOString(),
    hours: best.length,
    quality: target === 2 ? "great" : "ok",
  };
}

/**
 * Builds the timeline block. Returns null when there are no hourly rows.
 * @param {Array<{at:string,temp?:number,uv?:number,wind?:number,rain?:number,sky?:string}>} hours
 */
function buildTimeline(hours, { sunrise = null, sunset = null, now = new Date() } = {}) {
  if (!Array.isArray(hours) || hours.length === 0) return null;
  const nowMs = now.getTime();
  const day = daylightHours(
    hours.filter((h) => h && typeof h.at === "string" && Number.isFinite(Date.parse(h.at))),
    sunrise,
    sunset
  );
  if (!day.length) return null;
  const rated = day.map((h) => {
    const { quality, reasons } = rateHour(h);
    return {
      at: h.at,
      temp: isNum(h.temp) ? Math.round(h.temp) : null,
      uv: isNum(h.uv) ? Math.round(h.uv * 10) / 10 : null,
      wind: isNum(h.wind) ? Math.round(h.wind) : null,
      rain: isNum(h.rain) ? Math.round(h.rain) : null,
      sky: h.sky || null,
      quality,
      reasons,
      past: Date.parse(h.at) + HOUR_MS <= nowMs,
    };
  });
  return { hours: rated, best: bestWindow(rated) };
}

module.exports = { buildTimeline, rateHour, daylightHours, bestWindow };
