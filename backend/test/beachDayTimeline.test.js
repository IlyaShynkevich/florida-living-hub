const test = require("node:test");
const assert = require("node:assert/strict");
const { buildTimeline, rateHour } = require("../src/utils/beachDayTimeline");

// 2026-07-01 in Florida is EDT (UTC-4): local 8:00 = 12:00Z.
const at = (localHour) => new Date(Date.UTC(2026, 6, 1, localHour + 4)).toISOString();
const hour = (localHour, extra = {}) => ({
  at: at(localHour),
  temp: 82,
  uv: 5,
  wind: 8,
  rain: 10,
  sky: "Sunny",
  ...extra,
});

test("rateHour: clear, calm, warm hour is great", () => {
  assert.deepEqual(rateHour(hour(10)), { quality: "great", reasons: [] });
});

test("rateHour: rain, storms and strong wind make an hour poor", () => {
  assert.equal(rateHour(hour(10, { sky: "Rainy" })).quality, "poor");
  assert.equal(rateHour(hour(10, { sky: "Stormy" })).reasons[0], "Storms");
  assert.equal(rateHour(hour(10, { rain: 55 })).quality, "poor");
  assert.equal(rateHour(hour(10, { wind: 24 })).quality, "poor");
});

test("rateHour: breeze, strong sun, heat or some rain chance make an hour ok", () => {
  assert.deepEqual(rateHour(hour(10, { wind: 16 })), { quality: "ok", reasons: ["Breezy"] });
  assert.deepEqual(rateHour(hour(10, { uv: 9 })), { quality: "ok", reasons: ["Strong sun"] });
  assert.deepEqual(rateHour(hour(10, { temp: 94 })), { quality: "ok", reasons: ["Very hot"] });
  assert.deepEqual(rateHour(hour(10, { rain: 35 })), { quality: "ok", reasons: ["35% rain"] });
});

test("rateHour: an hour with no data has no rating (never guessed)", () => {
  const empty = { at: at(10), temp: null, uv: null, wind: null, rain: null, sky: null };
  assert.deepEqual(rateHour(empty), { quality: null, reasons: [] });
});

test("buildTimeline keeps only daylight hours between sunrise and sunset", () => {
  const hours = Array.from({ length: 24 }, (_, h) => hour(h));
  const t = buildTimeline(hours, {
    sunrise: new Date(Date.UTC(2026, 6, 1, 6 + 4, 35)).toISOString(), // 6:35 am
    sunset: new Date(Date.UTC(2026, 6, 1, 20 + 4, 25)).toISOString(), // 8:25 pm
    now: new Date(Date.UTC(2026, 6, 1, 4)), // midnight local
  });
  assert.equal(t.hours[0].at, at(6)); // the 6 am hour includes sunrise
  assert.equal(t.hours.at(-1).at, at(20)); // the 8 pm hour includes sunset
  assert.equal(t.hours.length, 15);
});

test("buildTimeline falls back to 7 am to 7 pm without sunrise/sunset (NWS backup)", () => {
  const hours = Array.from({ length: 24 }, (_, h) => hour(h, { uv: null }));
  const t = buildTimeline(hours, { now: new Date(Date.UTC(2026, 6, 1, 4)) });
  assert.equal(t.hours[0].at, at(7));
  assert.equal(t.hours.at(-1).at, at(19));
});

test("best window is the longest upcoming run of great hours", () => {
  const hours = [
    hour(8),
    hour(9),
    hour(10, { sky: "Rainy" }),
    hour(11),
    hour(12),
    hour(13),
    hour(14, { wind: 25 }),
  ];
  const t = buildTimeline(hours, { now: new Date(Date.UTC(2026, 6, 1, 4)) });
  assert.deepEqual(t.best, { start: at(11), end: at(14), hours: 3, quality: "great" });
});

test("past hours are marked and never chosen as the best window", () => {
  const hours = [hour(8), hour(9), hour(10), hour(11, { wind: 16 }), hour(12, { wind: 16 })];
  // Now is 10:30 local: 8 and 9 are over, 10 is still running.
  const t = buildTimeline(hours, { now: new Date(Date.UTC(2026, 6, 1, 14, 30)) });
  assert.deepEqual(
    t.hours.map((h) => h.past),
    [true, true, false, false, false]
  );
  assert.deepEqual(t.best, { start: at(10), end: at(11), hours: 1, quality: "great" });
});

test("when no great hour is left, the best ok stretch is offered", () => {
  const hours = [hour(15, { uv: 9 }), hour(16, { uv: 9 }), hour(17, { sky: "Stormy" })];
  const t = buildTimeline(hours, { now: new Date(Date.UTC(2026, 6, 1, 4)) });
  assert.equal(t.best.quality, "ok");
  assert.equal(t.best.hours, 2);
});

test("no good hours left today: best is null", () => {
  const hours = [hour(15, { sky: "Stormy" }), hour(16, { rain: 80 })];
  const t = buildTimeline(hours, { now: new Date(Date.UTC(2026, 6, 1, 4)) });
  assert.equal(t.best, null);
});

test("no hourly rows: no timeline", () => {
  assert.equal(buildTimeline([]), null);
  assert.equal(buildTimeline(undefined), null);
});

test("NWS backup periods become timeline hours (no UV, never guessed)", () => {
  const { conditionsFromHourly } = require("../src/services/nwsWeather");
  const start = Date.UTC(2026, 6, 1, 11); // 7 am EDT
  const periods = Array.from({ length: 6 }, (_, i) => ({
    startTime: new Date(start + i * 3600e3).toISOString(),
    endTime: new Date(start + (i + 1) * 3600e3).toISOString(),
    temperature: 84,
    temperatureUnit: "F",
    windSpeed: i === 5 ? "20 to 25 mph" : "5 mph",
    shortForecast: i === 3 ? "Chance Showers And Thunderstorms" : "Sunny",
    probabilityOfPrecipitation: { value: i === 3 ? 40 : 5 },
  }));
  const now = new Date(start);
  const c = conditionsFromHourly({ properties: { periods } }, now);
  assert.equal(c.extras.hours.length, 6);
  assert.deepEqual(c.extras.hours[0], {
    at: new Date(start).toISOString(),
    temp: 84,
    uv: null,
    wind: 5,
    rain: 5,
    sky: "Sunny",
  });
  const t = buildTimeline(c.extras.hours, { now });
  assert.equal(t.hours[3].quality, "poor"); // storms
  assert.equal(t.hours[5].quality, "poor"); // 25 mph
  assert.deepEqual(t.best, {
    start: new Date(start).toISOString(),
    end: new Date(start + 3 * 3600e3).toISOString(),
    hours: 3,
    quality: "great",
  });
});
