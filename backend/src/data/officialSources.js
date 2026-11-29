// Official, free places to double-check a beach before going. Built per beach
// from its coordinates and county, so nothing here is a guess about today's
// conditions — these are where the real, authoritative answers live.
//
// NWS forecast office: Collier County beaches are covered by NWS Miami (MFL);
// every other beach in this app is covered by NWS Tampa Bay (TBW).

function nwsOfficeFor(beach) {
  return /collier/i.test(beach.region) ? "mfl" : "tbw";
}

function officialSourcesFor(beach) {
  const office = nwsOfficeFor(beach);
  return [
    {
      label: "NWS forecast for this exact spot",
      url: `https://forecast.weather.gov/MapClick.php?lat=${beach.latitude}&lon=${beach.longitude}`,
      covers: "Hour-by-hour forecast and any active warnings",
    },
    {
      label: `NWS ${office === "mfl" ? "Miami" : "Tampa Bay"} beach & surf forecast`,
      url: `https://www.weather.gov/${office}/`,
      covers: "Daily rip current risk, surf height and beach hazards",
    },
    {
      label: "FWC red tide status",
      url: "https://myfwc.com/research/redtide/statewide/",
      covers: "Official red tide sampling results, updated several times a week",
    },
    {
      label: "Florida Healthy Beaches (water quality)",
      url: "https://www.floridahealth.gov/environmental-health/beach-water-quality/index.html",
      covers: "Bacteria testing and swim advisories by county",
    },
    {
      label: "NOAA rip current safety & flag meanings",
      url: "https://www.weather.gov/safety/ripcurrent",
      covers: "How to spot a rip current and what the beach flags mean",
    },
  ];
}

module.exports = { officialSourcesFor, nwsOfficeFor };
