/**
 * Tiny shared client for api.weather.gov (National Weather Service).
 * Free, no key, US-government public data. NWS asks every client to send a
 * User-Agent naming the app and a contact – set NWS_USER_AGENT in the env.
 */
const USER_AGENT =
  process.env.NWS_USER_AGENT ||
  "FloridaLivingHub/1.0 (github.com/IlyaShynkevich/florida-living-hub)";
const REQUEST_TIMEOUT_MS = Number(process.env.NWS_TIMEOUT_MS || 15000);

async function fetchNwsJson(url, label = "NWS API") {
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
    throw new Error(`${label} ${kind}`);
  }
  if (!res.ok) {
    let body = "";
    try {
      body = (await res.text()).slice(0, 300);
    } catch {
      body = "<unreadable body>";
    }
    const err = new Error(`${label} returned HTTP ${res.status} :: ${body}`);
    err.status = res.status;
    throw err;
  }
  try {
    return await res.json();
  } catch (err) {
    throw new Error(`${label} returned a non-JSON body (${err.message})`);
  }
}

module.exports = { fetchNwsJson, USER_AGENT };
