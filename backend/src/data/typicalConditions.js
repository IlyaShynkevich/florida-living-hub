// LAST-RESORT values: typical conditions for Florida's southwest Gulf Coast
// (Tampa Bay to Naples) by month. These are used ONLY when every live source
// (Open-Meteo, the NWS backup and any cached reading) is unavailable, so the
// site still shows something sensible instead of "unavailable".
//
// They are long-term averages, not today's weather. Every consumer labels
// them as "typical for <month>", and the Beach Day Score is not computed from
// them (weatherCondition is left null, so the score shows "–").
//
// Sources: rounded long-term NOAA climate normals (average daily high air
// temperature for Sarasota/Fort Myers), NOAA coastal water temperature
// guide (Gulf, Sarasota–Naples), and typical clear-sky midday UV for ~27°N.
// Index 0 = January.
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const AIR_HIGH_F = [72, 74, 78, 82, 87, 90, 91, 91, 90, 85, 79, 74];
const WATER_F = [64, 65, 70, 75, 81, 86, 87, 88, 86, 80, 72, 66];
const UV_MIDDAY = [5, 6, 8, 9, 10, 11, 11, 10, 9, 7, 5, 4];
const WIND_MPH = [10, 10, 11, 10, 9, 8, 7, 7, 8, 9, 10, 10];

/** Typical values for the beach's local month (America/New_York). */
function typicalFor(now = new Date()) {
  const month =
    Number(now.toLocaleDateString("en-US", { month: "numeric", timeZone: "America/New_York" })) - 1;
  return {
    month: MONTHS[month],
    airTemperature: AIR_HIGH_F[month],
    waterTemperature: WATER_F[month],
    uvIndex: UV_MIDDAY[month],
    windSpeed: WIND_MPH[month],
  };
}

module.exports = { typicalFor };
