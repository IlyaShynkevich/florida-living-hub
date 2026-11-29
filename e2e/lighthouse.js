// Measures page speed with Lighthouse (the same engine as Chrome DevTools and
// PageSpeed Insights) on a phone and a laptop profile, and prints a table.
//
// Used by .github/workflows/lighthouse.yml. To run it yourself:
//   npm i -g lighthouse
//   LH_TARGETS='[{"label":"Live site","url":"https://florida-living-hub.vercel.app/"}]' node e2e/lighthouse.js
//
// Each page is measured LH_RUNS times (default 3) and the middle result is
// kept, because single runs vary by a few points.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const targets = JSON.parse(process.env.LH_TARGETS || "[]");
const RUNS = Number(process.env.LH_RUNS || 3);
const FORMS = [
  { name: "Phone", flags: [] },
  { name: "Laptop", flags: ["--preset=desktop"] },
];

function runOnce(url, flags) {
  const out = path.join(os.tmpdir(), `lh-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  execFileSync(
    "lighthouse",
    [
      url,
      "--quiet",
      "--only-categories=performance",
      "--output=json",
      `--output-path=${out}`,
      "--chrome-flags=--headless=new --no-sandbox",
      ...flags,
    ],
    { stdio: ["ignore", "ignore", "inherit"], timeout: 180_000 }
  );
  const r = JSON.parse(fs.readFileSync(out, "utf8"));
  fs.unlinkSync(out);
  const a = r.audits;
  return {
    score: Math.round((r.categories.performance.score || 0) * 100),
    fcp: a["first-contentful-paint"].numericValue,
    lcp: a["largest-contentful-paint"].numericValue,
    tbt: a["total-blocking-time"].numericValue,
    cls: a["cumulative-layout-shift"].numericValue,
    si: a["speed-index"].numericValue,
    kb: a["total-byte-weight"].numericValue / 1024,
  };
}

const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;
const rows = [];
for (const t of targets) {
  for (const form of FORMS) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      try {
        runs.push(runOnce(t.url, form.flags));
      } catch (err) {
        console.error(`run failed for ${t.url} (${form.name}): ${err.message}`);
      }
    }
    if (!runs.length) {
      rows.push(`| ${t.label} | ${form.name} | failed | | | | | | |`);
      continue;
    }
    runs.sort((x, y) => x.score - y.score);
    const m = runs[Math.floor(runs.length / 2)];
    rows.push(
      `| ${t.label} | ${form.name} | **${m.score}** | ${sec(m.fcp)} | ${sec(m.lcp)} | ${Math.round(m.tbt)} ms | ${m.cls.toFixed(3)} | ${sec(m.si)} | ${Math.round(m.kb)} KB |`
    );
    console.log(rows[rows.length - 1]);
  }
}

const table = [
  `Lighthouse performance, middle of ${RUNS} runs. Higher score is better (100 max); lower times are better.`,
  "",
  "| Page | Device | Score | First paint (FCP) | Main content (LCP) | Blocking time | Layout shift | Speed index | Download size |",
  "|---|---|---|---|---|---|---|---|---|",
  ...rows,
  "",
].join("\n");

fs.writeFileSync(process.env.LH_OUT || "lighthouse-results.md", table);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
console.log("\n" + table);
