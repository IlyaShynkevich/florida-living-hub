// Writes frontend/src/data/shareMeta.json: the name, place, description and
// photo of each beach, used at build time for link previews (one small HTML
// page per beach with its own title and image). Run after editing beaches.js:
//   npm run share-meta
const fs = require("fs");
const path = require("path");
const { shareMeta } = require("./shareMetaData");

const OUT = path.join(__dirname, "..", "..", "frontend", "src", "data", "shareMeta.json");
fs.writeFileSync(OUT, JSON.stringify(shareMeta(), null, 2) + "\n");
console.log(`wrote ${shareMeta().length} beaches to ${path.relative(process.cwd(), OUT)}`);
