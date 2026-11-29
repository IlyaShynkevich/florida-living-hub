const test = require("node:test");
const assert = require("node:assert/strict");
const { shareMeta } = require("../scripts/shareMetaData");
const saved = require("../../frontend/src/data/shareMeta.json");

test("frontend link-preview data matches beaches.js (run `npm run share-meta` if not)", () => {
  assert.deepEqual(saved, shareMeta());
});
