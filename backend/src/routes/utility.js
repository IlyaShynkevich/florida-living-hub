const express = require("express");
const router = express.Router();
const {
  electricityBase,
  waterBase,
  internetCost,
  waterPerPerson,
} = require("../data/utilityRates");

// POST /api/utility-estimate
router.post("/utility-estimate", (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { city, apartmentSize, numberOfPeople, internetNeeded } = body;

    const validCities = Object.keys(electricityBase);
    const validSizes = ["Studio", "1 Bedroom", "2 Bedroom", "3 Bedroom"];

    if (typeof city !== "string" || !validCities.includes(city)) {
      return res.status(400).json({ success: false, message: "Invalid city" });
    }
    if (typeof apartmentSize !== "string" || !validSizes.includes(apartmentSize)) {
      return res.status(400).json({ success: false, message: "Invalid apartment size" });
    }
    // Accept 3 or "3", but not "3abc", 2.5, arrays or objects.
    const people =
      typeof numberOfPeople === "number" ||
      (typeof numberOfPeople === "string" && /^\d+$/.test(numberOfPeople.trim()))
        ? Number(numberOfPeople)
        : NaN;
    if (!Number.isInteger(people) || people < 1 || people > 5) {
      return res.status(400).json({ success: false, message: "Number of people must be 1–5" });
    }
    if (internetNeeded !== undefined && typeof internetNeeded !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "internetNeeded must be true or false" });
    }

    const electricity = electricityBase[city][apartmentSize];
    const water = waterBase[city] + people * waterPerPerson;
    const internet = internetNeeded ? internetCost : 0;
    const total = electricity + water + internet;

    res.json({
      success: true,
      data: {
        city,
        apartmentSize,
        numberOfPeople: people,
        estimates: {
          electricity,
          water,
          internet,
          total,
        },
        disclaimer: "These are rough estimates and should not be treated as exact prices.",
      },
    });
  } catch (err) {
    console.error("[utility] calculation failed:", err.stack || err);
    res.status(500).json({ success: false, message: "Calculation failed" });
  }
});

module.exports = router;
