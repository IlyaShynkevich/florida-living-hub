/**
 * Live smoke test: calls the REAL free APIs once and checks the answers parse.
 *   node scripts/smoke-live.js
 * Costs: 2 Open-Meteo calls (17 locations each), ~51 small NWS calls.
 * Exits non-zero if NWS alerts or the NWS backup fail. An Open-Meteo 429 is
 * reported but not fatal: on shared IPs (CI runners, Render) the free daily
 * quota may already be used up by others – that is exactly what the backup is for.
 */
process.env.WEATHER_CACHE_FILE = "off";
process.env.WEATHER_MIRROR_URL = "off";

const beaches = require("../src/data/beaches");
const weather = require("../src/services/weatherService");
const nwsBackup = require("../src/services/nwsWeather");
const alerts = require("../src/services/alertsService");

(async () => {
  let failed = false;

  await alerts.refresh();
  const a = alerts.getStatus();
  console.log(
    `NWS alerts: ${a.status}, ${a.beachesFetched}/${beaches.length} beaches, failing: ${a.beachesFailing.join(", ") || "none"}`
  );
  if (a.beachesFetched !== beaches.length) failed = true;

  await nwsBackup.refresh();
  const b = nwsBackup.getStatus();
  console.log(
    `NWS backup weather: ${b.beachesLoaded}/${beaches.length} beaches, failing: ${b.beachesFailing.join(", ") || "none"}`
  );
  for (const beach of beaches) {
    const c = nwsBackup.getConditions(beach.id);
    if (!c) continue;
    console.log(
      `  ${beach.id}: ${c.airTemperature}°F, wind ${c.windSpeed} mph, ${c.weatherCondition}, rain max ${c.extras.rainChanceMaxToday}%`
    );
    if (c.airTemperature == null || c.windSpeed == null || c.weatherCondition == null) {
      console.log(`    ^ incomplete: ${c.issues.join("; ")}`);
      failed = true;
    }
  }
  if (b.beachesLoaded !== beaches.length) failed = true;

  await weather.refresh();
  const w = weather.getStatus();
  if (w.status === "live") {
    const c = weather.getConditions(beaches[0].id);
    console.log(
      `Open-Meteo: live. ${beaches[0].id}: ${c.airTemperature}°F, water ${c.waterTemperature}°F, UV ${c.uvIndex}, waves ${c.extras.waveHeightFt} ft, ${c.extras.tides.length} tide turns, sunset ${c.extras.sunset}`
    );
    if (c.extras.missing.length) {
      console.log(`  missing extras: ${c.extras.missing.join(", ")}`);
      failed = true;
    }
    // Beach day timeline: the extra hourly columns must really arrive.
    const hours = c.extras.hours || [];
    const full = hours.filter((h) => h.temp !== null && h.wind !== null && h.uv !== null && h.sky);
    console.log(`  timeline: ${hours.length} hourly rows, ${full.length} complete`);
    if (hours.length === 0 || full.length < hours.length / 2) failed = true;
  } else {
    console.log(`Open-Meteo: ${w.status} – ${w.error && w.error.message}`);
    if (!(w.error && /HTTP 429/.test(w.error.message))) failed = true;
  }
  weather.stop();

  console.log(failed ? "\nSMOKE TEST FAILED" : "\nSMOKE TEST PASSED");
  process.exit(failed ? 1 : 0);
})();
