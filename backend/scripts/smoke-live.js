/**
 * Live smoke test: calls the REAL free APIs once and checks the answers parse.
 *   node scripts/smoke-live.js
 * Costs: 2 Open-Meteo calls (17 locations each), ~51 small NWS calls, 1 FWC call.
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
const redTide = require("../src/services/redTideService");

(async () => {
  let failed = false;

  await alerts.refresh();
  const a = alerts.getStatus();
  console.log(
    `NWS alerts: ${a.status}, ${a.beachesFetched}/${beaches.length} beaches, failing: ${a.beachesFailing.join(", ") || "none"}`
  );
  if (a.beachesFetched !== beaches.length) failed = true;

  // FWC red tide samples: the query must work and the rows must parse.
  await redTide.refresh();
  const r = redTide.getStatus();
  console.log(
    `FWC red tide: ${r.status}, ${r.samples} sample(s) in the last ${r.windowDays} days${r.error ? ` – ${r.error.message}` : ""}`
  );
  if (r.status !== "live") failed = true;
  for (const beach of beaches) {
    const t = redTide.getBeachRedTide(beach.id);
    console.log(
      `  ${beach.id}: ${t.status}${t.level ? ` ${t.level} (${t.maxCellsPerLiter} cells/L, ${t.sampledAt.slice(0, 10)}, ${t.location})` : ""}`
    );
  }
  redTide.stop();
  // How fresh is FWC's layer at all? (Newest sample anywhere in Florida.)
  try {
    const qs = new URLSearchParams({
      where: "1=1",
      outFields: "SAMPLE_DATE,LOCATION,COUNT_,LATITUDE,LONGITUDE",
      orderByFields: "SAMPLE_DATE DESC",
      resultRecordCount: "5",
      returnGeometry: "false",
      f: "json",
    });
    const res = await fetch(`${redTide.LAYER_URL}?${qs}`);
    const body = await res.json();
    for (const f of body.features || []) {
      const x = f.attributes;
      console.log(
        `  newest in layer: ${new Date(x.SAMPLE_DATE).toISOString().slice(0, 10)} ${x.LOCATION} ${x.COUNT_} cells/L (${x.LATITUDE}, ${x.LONGITUDE})`
      );
    }
    if (body.error) console.log(`  newest query error: ${JSON.stringify(body.error)}`);
  } catch (err) {
    console.log(`  newest query failed: ${err.message}`);
  }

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
