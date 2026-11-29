const beaches = require("../src/data/beaches");

/** The few beach fields a link preview needs. */
function shareMeta() {
  return beaches.map((b) => ({
    id: b.id,
    name: b.name,
    place: `${b.cityOrArea}, ${b.region}`,
    description: b.shortDescription,
    image: b.imageUrl,
  }));
}

module.exports = { shareMeta };
