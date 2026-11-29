// Utility calculator math: every city and size, and string/number input.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const {
  electricityBase,
  waterBase,
  internetCost,
  waterPerPerson,
} = require("../src/data/utilityRates");

async function withServer(fn) {
  const server = createApp({ allowedOrigins: [], isProduction: false }).listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

const post = (base, body) =>
  fetch(`${base}/api/utility-estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

test("matches the published rates for every city and size", async () => {
  await withServer(async (base) => {
    for (const city of Object.keys(electricityBase)) {
      for (const apartmentSize of Object.keys(electricityBase[city])) {
        const res = await post(base, {
          city,
          apartmentSize,
          numberOfPeople: 3,
          internetNeeded: true,
        });
        assert.equal(res.status, 200);
        const { estimates } = (await res.json()).data;
        assert.equal(estimates.electricity, electricityBase[city][apartmentSize]);
        assert.equal(estimates.water, waterBase[city] + 3 * waterPerPerson);
        assert.equal(estimates.internet, internetCost);
        assert.equal(estimates.total, estimates.electricity + estimates.water + estimates.internet);
      }
    }
  });
});

test("Tampa 2 Bedroom, 2 people, no internet is 140 + 36 = 176", async () => {
  await withServer(async (base) => {
    const body = await (
      await post(base, {
        city: "Tampa",
        apartmentSize: "2 Bedroom",
        numberOfPeople: "2",
        internetNeeded: false,
      })
    ).json();
    assert.deepEqual(body.data.estimates, { electricity: 140, water: 36, internet: 0, total: 176 });
    assert.equal(body.data.numberOfPeople, 2);
    assert.match(body.data.disclaimer, /rough estimates/);
  });
});

test("internetNeeded may be left out", async () => {
  await withServer(async (base) => {
    const res = await post(base, { city: "Miami", apartmentSize: "Studio", numberOfPeople: 1 });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.estimates.internet, 0);
  });
});

test("people outside 1 to 5 are rejected", async () => {
  await withServer(async (base) => {
    for (const n of [0, 6, -1, "", " "]) {
      const res = await post(base, { city: "Miami", apartmentSize: "Studio", numberOfPeople: n });
      assert.equal(res.status, 400, `numberOfPeople=${JSON.stringify(n)}`);
    }
  });
});

test("GET is not allowed on the calculator", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/utility-estimate`);
    assert.equal(res.status, 404);
  });
});
