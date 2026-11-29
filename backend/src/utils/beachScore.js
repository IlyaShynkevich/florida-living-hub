/**
 * Beach Day Score – the single source of truth for beach scoring.
 * Returns a 0–100 score, a Go/Caution/Avoid label, an explanation,
 * a list of warning reasons, and a list of positive reasons.
 *
 * Inputs are mixed-provenance: uvIndex, airTemperature, windSpeed,
 * weatherCondition, waveHeightFt and rainChanceRestOfDay are LIVE (Open-Meteo,
 * via services/weatherService.js); ripCurrentRisk/ripCurrentStatus and alerts
 * are LIVE (NWS, via services/alertsService.js); redTideStatus is LIVE from FWC
 * samples (services/redTideService.js) and null when there is no recent sample.
 *
 * When a live weather input is missing (null), it is NOT defaulted – the factor
 * is skipped, a visible warning is added, and the label is capped at "Caution"
 * so a partial score is never presented as a confident "Go".
 *
 * This does NOT guarantee beach safety. Always check official local
 * conditions before visiting.
 */
function calculateBeachScore(beach) {
  const {
    uvIndex,
    airTemperature,
    ripCurrentRisk, // 'Moderate' | 'High' | null (null = no NWS statement, NOT "low")
    ripCurrentStatus, // 'alert' | 'no-alert' | 'unavailable'
    alerts = [], // active NWS alerts (normalized, see alertsService.js)
    waveHeightFt,
    rainChanceRestOfDay,
    redTideStatus, // 'None' | 'Low' | 'Medium' | 'High' | null (no recent FWC sample)
    weatherCondition, // 'Sunny' | 'Partly Cloudy' | 'Cloudy' | 'Rainy' | 'Stormy'
    windSpeed,
    parkingNotes,
    uvNotProvided, // true when the active weather source has no UV at all (NWS)
  } = beach;

  const heatRisk = deriveHeatRisk(airTemperature);
  const parkingDifficulty = deriveParkingDifficulty(parkingNotes);

  let score = 100;
  const warnings = [];
  const positives = [];

  // --- Rip current (major safety factor, live from NWS statements) ---
  if (ripCurrentRisk === "High") {
    score -= 40;
    warnings.push(
      "NWS warns of a high rip current risk – swimming is not recommended. Check flags and stay out of the water."
    );
  } else if (ripCurrentRisk === "Moderate") {
    score -= 18;
    warnings.push(
      "NWS beach hazards statement for rip currents – swim near a lifeguard and stay close to shore."
    );
  } else if (ripCurrentStatus === "no-alert") {
    // No statement is not the same as "low risk" – say only what is true.
    positives.push("No NWS rip current warning in effect. Still check the beach flags.");
  } else if (ripCurrentStatus === "unavailable") {
    warnings.push(
      "Rip current alerts could not be checked right now – look at the beach flags before swimming."
    );
  }

  // --- Other active NWS alerts (storms, tropical, flood, heat, marine...) ---
  const otherAlerts = alerts.filter(
    (a) => a.event !== "Rip Current Statement" && a.event !== "Beach Hazards Statement"
  );
  const severe = otherAlerts.filter((a) => a.severity === "Extreme" || a.severity === "Severe");
  const moderate = otherAlerts.filter((a) => a.severity === "Moderate");
  const minor = otherAlerts.filter((a) => a.severity === "Minor");
  if (severe.length > 0) {
    score -= 45;
    warnings.push(
      `${severe.map((a) => a.event).join(", ")} in effect – follow official instructions and avoid the beach.`
    );
  }
  if (moderate.length > 0) {
    score -= 12;
    warnings.push(
      `${moderate.map((a) => a.event).join(", ")} in effect – read the alert before going.`
    );
  }
  if (minor.length > 0) {
    score -= 4;
    warnings.push(`${minor.map((a) => a.event).join(", ")} in effect.`);
  }

  // --- Red tide (major safety factor) ---
  if (redTideStatus === "High") {
    score -= 40;
    warnings.push(
      "Red tide at medium or high levels in FWC samples nearby – breathing irritation likely near the water. Most people should avoid the beach."
    );
  } else if (redTideStatus === "Medium") {
    score -= 22;
    warnings.push(
      "Low red tide levels in FWC samples nearby – people with asthma or breathing problems may feel irritation. Check local advisories."
    );
  } else if (redTideStatus === "Low") {
    score -= 10;
    warnings.push(
      "Very low red tide levels in FWC samples nearby – sensitive people may notice irritation."
    );
  } else if (redTideStatus === "None") {
    positives.push("No red tide in recent FWC samples nearby.");
  }

  // --- Weather ---
  if (weatherCondition === "Stormy") {
    score -= 45;
    warnings.push(
      "Stormy conditions – do not enter the water. Lightning and strong surf are serious hazards."
    );
  } else if (weatherCondition === "Rainy") {
    score -= 25;
    warnings.push("Rainy conditions expected – reduced visibility and comfort.");
  } else if (weatherCondition === "Cloudy") {
    score -= 5;
  } else if (weatherCondition === "Sunny") {
    positives.push("Sunny skies.");
  } else if (weatherCondition === "Partly Cloudy") {
    positives.push("Partly cloudy – good beach weather.");
  }

  // --- UV index ---
  if (uvIndex >= 11) {
    score -= 12;
    warnings.push(
      "Extreme UV index – SPF 50+ required. Seek shade at midday and reapply sunscreen every 90 min."
    );
  } else if (uvIndex >= 8) {
    score -= 6;
    warnings.push("High UV index – sunscreen and hat recommended, especially 10 am – 4 pm.");
  } else if (uvIndex != null && uvIndex <= 5) {
    positives.push("Mild UV levels.");
  }

  // --- Heat risk ---
  if (heatRisk === "Extreme") {
    score -= 18;
    warnings.push(
      "Extreme heat – stay hydrated, limit midday exposure, and take regular shade breaks."
    );
  } else if (heatRisk === "High") {
    score -= 8;
    warnings.push("High heat – drink water frequently and take breaks in shade.");
  } else if (heatRisk === "Low") {
    positives.push("Comfortable air temperature.");
  }

  // --- Wind speed ---
  if (windSpeed >= 25) {
    score -= 15;
    warnings.push("Strong winds – blowing sand and rough surf likely.");
  } else if (windSpeed >= 20) {
    score -= 8;
    warnings.push("Elevated wind – expect choppy water and blowing sand.");
  } else if (windSpeed >= 15) {
    score -= 4;
    warnings.push("Moderate wind – some chop in the water.");
  } else if (windSpeed != null && windSpeed < 10) {
    positives.push("Light winds – calm water conditions.");
  }

  // --- Waves (live, Open-Meteo marine) ---
  if (waveHeightFt >= 6) {
    score -= 15;
    warnings.push(`Rough surf – waves around ${waveHeightFt} ft. Swimming is risky.`);
  } else if (waveHeightFt >= 4) {
    score -= 6;
    warnings.push(`Choppy surf – waves around ${waveHeightFt} ft.`);
  } else if (waveHeightFt != null && waveHeightFt < 2) {
    positives.push("Small waves – calm water for swimming.");
  }

  // --- Rain later today (live, Open-Meteo hourly) ---
  // Only when it is not already raining; the weather factor covers that case.
  if (rainChanceRestOfDay >= 60 && weatherCondition !== "Rainy" && weatherCondition !== "Stormy") {
    score -= 5;
    warnings.push(
      `Rain likely later today (up to ${rainChanceRestOfDay}% chance) – plan around it.`
    );
  }

  // --- Parking (convenience only – small impact) ---
  if (parkingDifficulty === "Difficult") {
    score -= 6;
    warnings.push(
      "Parking is very limited – arrive early or use rideshare / trolley if available."
    );
  } else if (parkingDifficulty === "Moderate") {
    score -= 2;
  } else if (parkingDifficulty === "Easy") {
    positives.push("Parking is relatively easy to find.");
  }

  // --- Missing live inputs (never silently defaulted) ---
  const missingLive = [];
  if (airTemperature == null) missingLive.push("air temperature");
  if (uvIndex == null && !uvNotProvided) missingLive.push("UV index");
  if (uvIndex == null && uvNotProvided) {
    warnings.push(
      "UV index isn't included in today's weather source – in Florida, assume strong midday sun and use SPF 30+."
    );
  }
  if (windSpeed == null) missingLive.push("wind speed");
  if (weatherCondition == null) missingLive.push("weather condition");

  score = Math.max(0, Math.min(100, Math.round(score)));

  let label, explanation;
  if (score >= 70) {
    label = "Go";
    explanation =
      "Conditions look favorable for a beach day based on live weather, NWS alerts and FWC red tide samples. Confirm with official local sources before going.";
  } else if (score >= 40) {
    label = "Caution";
    explanation =
      "One or more factors warrant attention. Review the warnings below and check official local advisories.";
  } else {
    label = "Avoid";
    explanation =
      "Significant risks make this a poor candidate for a beach day. Check official local conditions before visiting.";
  }

  if (missingLive.length > 0) {
    // Live weather is missing for this beach. Those factors were skipped rather
    // than defaulted, so the score is incomplete – say so loudly and refuse to
    // present it as a confident "Go".
    warnings.unshift(
      `Live weather data unavailable (${missingLive.join(", ")}) – this score does not reflect current conditions. Check official local forecasts before going.`
    );
    if (label === "Go") {
      label = "Caution";
      explanation =
        "Live weather could not be retrieved, so this score is incomplete. Check official local forecasts and advisories before going.";
    }
    // Null the number rather than publish it. Skipped factors deduct nothing, so
    // a partial score reads misleadingly high (e.g. "100" next to "Caution").
    // Callers render null as "–". The label still carries the verdict.
    score = null;
  }

  return {
    score,
    label,
    explanation,
    warnings,
    positives,
    parkingDifficulty,
    heatRisk,
    missingLiveInputs: missingLive,
  };
}

/**
 * Derives a heat risk level from air temperature.
 * Florida-calibrated: 90°F+ is meaningful heat for sustained beach activity.
 */
function deriveHeatRisk(airTemperature) {
  if (airTemperature == null) return "Moderate";
  if (airTemperature >= 105) return "Extreme";
  if (airTemperature >= 98) return "High";
  if (airTemperature >= 90) return "Moderate";
  return "Low";
}

/**
 * Derives parking difficulty from free-text parking notes.
 * Conservative – defaults to Moderate when uncertain.
 */
function deriveParkingDifficulty(parkingNotes) {
  if (!parkingNotes) return "Moderate";
  const s = parkingNotes.toLowerCase();
  if (
    s.includes("fills fast") ||
    s.includes("very busy") ||
    s.includes("very limited") ||
    s.includes("limited public parking")
  ) {
    return "Difficult";
  }
  if (
    s.includes("limited") ||
    s.includes("paid") ||
    s.includes("can be tight") ||
    s.includes("can still fill") ||
    s.includes("metered")
  ) {
    return "Moderate";
  }
  return "Easy";
}

module.exports = { calculateBeachScore, deriveHeatRisk, deriveParkingDifficulty };
