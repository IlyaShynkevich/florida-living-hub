// Static data checks: the 17 beaches, their photos, coordinates and official
// sources. Catches a typo or a missing photo before it reaches the site.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const beaches = require("../src/data/beaches");
const { officialSourcesFor } = require("../src/data/officialSources");
const typical = require("../src/data/typicalConditions");

const PUBLIC_DIR = path.join(__dirname, "..", "..", "frontend", "public");

test("there are exactly 17 beaches with unique ids and names", () => {
  assert.equal(beaches.length, 17);
  assert.equal(new Set(beaches.map((b) => b.id)).size, 17);
  assert.equal(new Set(beaches.map((b) => b.name)).size, 17);
});

test("every beach has the fields the frontend renders", () => {
  for (const b of beaches) {
    assert.match(b.id, /^[a-z0-9-]+$/, `${b.id}: id must be URL safe`);
    for (const f of [
      "name",
      "region",
      "cityOrArea",
      "shortDescription",
      "parkingNotes",
      "accessNotes",
      "cautionNotes",
    ]) {
      assert.equal(typeof b[f], "string", `${b.id}.${f}`);
      assert.ok(b[f].length > 0, `${b.id}.${f} is empty`);
    }
    assert.equal(typeof b.familyFriendly, "boolean", `${b.id}.familyFriendly`);
    for (const f of ["bestFor", "nearbyFoodIdeas", "nearbyActivityIdeas", "tips"]) {
      assert.ok(Array.isArray(b[f]) && b[f].length > 0, `${b.id}.${f}`);
    }
    // Red tide is live from FWC now: no hardcoded demo value may remain.
    assert.equal(b.redTideStatus, undefined, `${b.id} still has a demo redTideStatus`);
  }
});

test("coordinates are on Florida's Gulf Coast", () => {
  for (const b of beaches) {
    assert.ok(b.latitude > 25.5 && b.latitude < 28.5, `${b.id} latitude ${b.latitude}`);
    assert.ok(b.longitude > -83.2 && b.longitude < -81.5, `${b.id} longitude ${b.longitude}`);
  }
});

test("every beach photo exists in frontend/public", () => {
  for (const b of beaches) {
    assert.match(b.imageUrl, /^\/images\/beaches\/.+\.jpg$/, `${b.id}.imageUrl`);
    const file = path.join(PUBLIC_DIR, b.imageUrl);
    assert.ok(fs.existsSync(file), `missing photo ${file}`);
    assert.ok(fs.statSync(file).size > 5000, `${b.imageUrl} looks empty`);
  }
});

test("the four home page beaches exist by exact name", () => {
  // Must match HERO_BEACHES in frontend/src/components/HeroBeachSwitcher.
  for (const name of [
    "Siesta Key Beach",
    "Clearwater Beach",
    "Anna Maria Island Beach",
    "St. Pete Beach",
  ]) {
    assert.ok(
      beaches.some((b) => b.name === name),
      `missing ${name}`
    );
  }
});

test("official sources are https links and Collier uses NWS Miami", () => {
  for (const b of beaches) {
    const sources = officialSourcesFor(b);
    assert.ok(sources.length >= 4);
    for (const s of sources) assert.match(s.url, /^https:\/\//);
    const office = sources[1].url;
    if (/collier/i.test(b.region)) assert.match(office, /\/mfl\//, b.id);
    else assert.match(office, /\/tbw\//, b.id);
  }
});

test("typical conditions exist for all 12 months", () => {
  for (let m = 0; m < 12; m++) {
    const t = typical.typicalFor(new Date(Date.UTC(2026, m, 15, 17)));
    assert.equal(typeof t.month, "string");
    assert.ok(t.airTemperature > 60 && t.airTemperature < 100, `${t.month} air`);
  }
});

test("beach text never uses an em dash", () => {
  assert.ok(!JSON.stringify(beaches).includes("\u2014"));
});
