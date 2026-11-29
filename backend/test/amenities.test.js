const test = require("node:test");
const assert = require("node:assert");
const beaches = require("../src/data/beaches");
const { amenities, amenitiesFor, AMENITY_FIELDS } = require("../src/data/beachAmenities");

const ALLOWED = {
  parking: ["free", "paid", "unknown"],
  food: ["yes", "nearby", "no", "unknown"],
  default: ["yes", "limited", "no", "unknown"],
};

test("every beach has an amenities entry with official sources", () => {
  for (const b of beaches) {
    const entry = amenities[b.id];
    assert.ok(entry, `missing amenities for ${b.id}`);
    assert.ok(entry.sources.length > 0, `no sources for ${b.id}`);
    for (const s of entry.sources) assert.match(s.url, /^https:\/\//, `${b.id} source url`);
  }
  // no orphan entries for beaches that no longer exist
  for (const id of Object.keys(amenities)) {
    assert.ok(
      beaches.some((b) => b.id === id),
      `amenities for unknown beach ${id}`
    );
  }
});

test("amenity statuses use only known values", () => {
  for (const b of beaches) {
    const a = amenitiesFor(b.id);
    for (const f of AMENITY_FIELDS) {
      const allowed = ALLOWED[f] || ALLOWED.default;
      assert.ok(allowed.includes(a[f].status), `${b.id}.${f} has status "${a[f].status}"`);
    }
  }
});

test("unknown beach ids return every field as unknown", () => {
  const a = amenitiesFor("not-a-beach");
  for (const f of AMENITY_FIELDS) assert.strictEqual(a[f].status, "unknown");
  assert.deepStrictEqual(a.sources, []);
});

test("amenity text never uses an em dash", () => {
  assert.ok(!JSON.stringify(amenities).includes("\u2014"));
});
