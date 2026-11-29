// Regenerates frontend/src/test/fixtures/beaches.json: a real GET /api/beaches
// response built from the fake Open-Meteo/NWS data in test/helpers/fakeUpstream.js.
// Run after changing the API shape:  npm run fixture
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";
const fs = require("fs");
const path = require("path");
const { createFakeFetch } = require("../test/helpers/fakeUpstream");

const realFetch = global.fetch;
global.fetch = createFakeFetch({ ripAlertBeaches: ["siesta-key"] });
const { createApp } = require("../src/app");

const OUT = path.join(__dirname, "..", "..", "frontend", "src", "test", "fixtures", "beaches.json");
const server = createApp({ allowedOrigins: [], isProduction: false }).listen(0, async () => {
  const res = await realFetch(`http://127.0.0.1:${server.address().port}/api/beaches`);
  const body = await res.json();
  fs.writeFileSync(OUT, JSON.stringify(body, null, 1) + "\n");
  console.log(`wrote ${body.data.length} beaches to ${path.relative(process.cwd(), OUT)}`);
  process.exit(0);
});
