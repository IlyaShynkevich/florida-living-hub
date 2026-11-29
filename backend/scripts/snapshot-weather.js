/**
 * Fetches Open-Meteo once for all beaches and writes the snapshot file that
 * the backend's GitHub mirror reads (same format as its on-disk cache).
 *   node scripts/snapshot-weather.js <output.json>
 * Run by .github/workflows/weather-snapshot.yml every 30 minutes.
 * Exits non-zero (and writes nothing) unless Open-Meteo answered for real.
 */
const path = require("path");

const out = process.argv[2];
if (!out) {
  console.error("usage: node scripts/snapshot-weather.js <output.json>");
  process.exit(2);
}
// The service saves its snapshot to this file after a successful refresh.
process.env.WEATHER_CACHE_FILE = path.resolve(out);
process.env.WEATHER_MIRROR_URL = "off"; // never read the mirror while building it

const weather = require("../src/services/weatherService");

(async () => {
  await weather.refresh();
  const status = weather.getStatus();
  weather.stop();
  if (status.status !== "live" || status.via !== "direct") {
    console.error(
      `Open-Meteo not live (${status.status}): ${status.error && status.error.message}`
    );
    process.exit(1);
  }
  console.log(`snapshot written to ${out} (fetched ${status.fetchedAt})`);
})();
