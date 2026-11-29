// Unit tests for the Beach Day Score (src/utils/beachScore.js).
// Pure function, no network.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateBeachScore,
  deriveHeatRisk,
  deriveParkingDifficulty,
} = require("../src/utils/beachScore");

// A perfect day: every live input present and good.
const GOOD = {
  uvIndex: 4,
  airTemperature: 80,
  windSpeed: 5,
  weatherCondition: "Sunny",
  waveHeightFt: 1,
  rainChanceRestOfDay: 10,
  ripCurrentRisk: null,
  ripCurrentStatus: "no-alert",
  alerts: [],
  redTideStatus: "None",
  parkingNotes: "Large free lot.",
};

test("a perfect day scores 100 and is a Go", () => {
  const r = calculateBeachScore(GOOD);
  assert.equal(r.score, 100);
  assert.equal(r.label, "Go");
  assert.deepEqual(r.warnings, []);
  assert.ok(r.positives.length >= 5);
  assert.equal(r.heatRisk, "Low");
  assert.equal(r.parkingDifficulty, "Easy");
  assert.deepEqual(r.missingLiveInputs, []);
});

test("high rip current alone drops to Caution", () => {
  const r = calculateBeachScore({ ...GOOD, ripCurrentRisk: "High", ripCurrentStatus: "alert" });
  assert.equal(r.score, 60);
  assert.equal(r.label, "Caution");
  assert.match(r.warnings[0], /high rip current/i);
});

test("moderate rip current deducts 18", () => {
  assert.equal(
    calculateBeachScore({ ...GOOD, ripCurrentRisk: "Moderate", ripCurrentStatus: "alert" }).score,
    82
  );
});

test("unavailable rip feed warns but does not deduct", () => {
  const r = calculateBeachScore({ ...GOOD, ripCurrentStatus: "unavailable" });
  assert.equal(r.score, 100);
  assert.ok(r.warnings.some((w) => /could not be checked/.test(w)));
});

test("stormy weather plus high rip current is Avoid", () => {
  const r = calculateBeachScore({
    ...GOOD,
    weatherCondition: "Stormy",
    ripCurrentRisk: "High",
    ripCurrentStatus: "alert",
  });
  assert.equal(r.score, 15);
  assert.equal(r.label, "Avoid");
});

test("severe NWS alerts deduct 45, rip/beach-hazard statements are not double counted", () => {
  const r = calculateBeachScore({
    ...GOOD,
    alerts: [
      { event: "Tropical Storm Warning", severity: "Severe" },
      { event: "Rip Current Statement", severity: "Moderate" },
    ],
  });
  assert.equal(r.score, 55);
  assert.ok(r.warnings.some((w) => w.startsWith("Tropical Storm Warning in effect")));
  assert.ok(!r.warnings.some((w) => w.startsWith("Rip Current Statement in effect")));
});

test("moderate and minor alerts deduct 12 and 4", () => {
  const r = calculateBeachScore({
    ...GOOD,
    alerts: [
      { event: "Heat Advisory", severity: "Moderate" },
      { event: "Small Craft Advisory", severity: "Minor" },
    ],
  });
  assert.equal(r.score, 84);
});

test("red tide levels deduct 10 / 22 / 40", () => {
  assert.equal(calculateBeachScore({ ...GOOD, redTideStatus: "Low" }).score, 90);
  assert.equal(calculateBeachScore({ ...GOOD, redTideStatus: "Medium" }).score, 78);
  assert.equal(calculateBeachScore({ ...GOOD, redTideStatus: "High" }).score, 60);
});

test("weather conditions", () => {
  assert.equal(calculateBeachScore({ ...GOOD, weatherCondition: "Rainy" }).score, 75);
  assert.equal(calculateBeachScore({ ...GOOD, weatherCondition: "Cloudy" }).score, 95);
  assert.equal(calculateBeachScore({ ...GOOD, weatherCondition: "Partly Cloudy" }).score, 100);
});

test("UV thresholds", () => {
  assert.equal(calculateBeachScore({ ...GOOD, uvIndex: 8 }).score, 94);
  assert.equal(calculateBeachScore({ ...GOOD, uvIndex: 11 }).score, 88);
  assert.equal(calculateBeachScore({ ...GOOD, uvIndex: 7 }).score, 100);
});

test("wind thresholds", () => {
  assert.equal(calculateBeachScore({ ...GOOD, windSpeed: 15 }).score, 96);
  assert.equal(calculateBeachScore({ ...GOOD, windSpeed: 20 }).score, 92);
  assert.equal(calculateBeachScore({ ...GOOD, windSpeed: 25 }).score, 85);
});

test("wave thresholds and the wave height shows in the warning", () => {
  assert.equal(calculateBeachScore({ ...GOOD, waveHeightFt: 4 }).score, 94);
  const rough = calculateBeachScore({ ...GOOD, waveHeightFt: 6.5 });
  assert.equal(rough.score, 85);
  assert.ok(rough.warnings.some((w) => w.includes("6.5 ft")));
});

test("rain later today only counts when it is not already raining", () => {
  assert.equal(calculateBeachScore({ ...GOOD, rainChanceRestOfDay: 60 }).score, 95);
  assert.equal(
    calculateBeachScore({ ...GOOD, weatherCondition: "Rainy", rainChanceRestOfDay: 90 }).score,
    75
  );
});

test("heat risk deducts for high and extreme air temperature", () => {
  assert.equal(calculateBeachScore({ ...GOOD, airTemperature: 98 }).score, 92);
  assert.equal(calculateBeachScore({ ...GOOD, airTemperature: 105 }).score, 82);
});

test("parking difficulty deducts a little", () => {
  assert.equal(calculateBeachScore({ ...GOOD, parkingNotes: "Fills fast on weekends." }).score, 94);
  assert.equal(calculateBeachScore({ ...GOOD, parkingNotes: "Paid metered parking." }).score, 98);
});

test("score never goes below 0", () => {
  const r = calculateBeachScore({
    ...GOOD,
    weatherCondition: "Stormy",
    ripCurrentRisk: "High",
    redTideStatus: "High",
    alerts: [{ event: "Hurricane Warning", severity: "Extreme" }],
  });
  assert.equal(r.score, 0);
  assert.equal(r.label, "Avoid");
});

test("missing live weather nulls the score and caps at Caution", () => {
  const r = calculateBeachScore({
    ...GOOD,
    airTemperature: null,
    uvIndex: null,
    windSpeed: null,
    weatherCondition: null,
  });
  assert.equal(r.score, null);
  assert.equal(r.label, "Caution");
  assert.deepEqual(r.missingLiveInputs, [
    "air temperature",
    "UV index",
    "wind speed",
    "weather condition",
  ]);
  assert.match(r.warnings[0], /Live weather data unavailable/);
});

test("missing data never upgrades an Avoid", () => {
  const r = calculateBeachScore({
    ...GOOD,
    airTemperature: null,
    weatherCondition: "Stormy",
    ripCurrentRisk: "High",
  });
  assert.equal(r.label, "Avoid");
  assert.equal(r.score, null);
});

test("NWS source without UV is not treated as missing data", () => {
  const r = calculateBeachScore({ ...GOOD, uvIndex: null, uvNotProvided: true });
  assert.equal(r.score, 100);
  assert.equal(r.label, "Go");
  assert.ok(r.warnings.some((w) => /UV index isn't included/.test(w)));
});

test("deriveHeatRisk boundaries", () => {
  assert.equal(deriveHeatRisk(null), "Moderate");
  assert.equal(deriveHeatRisk(89), "Low");
  assert.equal(deriveHeatRisk(90), "Moderate");
  assert.equal(deriveHeatRisk(98), "High");
  assert.equal(deriveHeatRisk(105), "Extreme");
});

test("deriveParkingDifficulty keywords", () => {
  assert.equal(deriveParkingDifficulty(""), "Moderate");
  assert.equal(deriveParkingDifficulty("Very limited street parking"), "Difficult");
  assert.equal(deriveParkingDifficulty("Limited public parking near the pier"), "Difficult");
  assert.equal(deriveParkingDifficulty("Metered spaces"), "Moderate");
  assert.equal(deriveParkingDifficulty("Plenty of free spaces"), "Easy");
});

test("score text never uses an em dash", () => {
  const r = calculateBeachScore({
    ...GOOD,
    airTemperature: null,
    ripCurrentRisk: "High",
    uvIndex: 12,
    windSpeed: 30,
  });
  assert.ok(!JSON.stringify(r).includes("\u2014"));
});
