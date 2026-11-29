// Turns raw beach numbers into a word and a tone, so the beach page can show
// each value as a meter people read at a glance instead of a row of text.
//
// tone: 'good' | 'fair' | 'poor' | 'bad' | 'none' (no data or no verdict)
// pct: where the value sits on the meter, 0 to 1, or null when unknown.
//
// Bands come from public scales where one exists (UV: the WHO/EPA UV index
// categories) and from typical beach-day comfort otherwise. They describe the
// number, they are not safety advice.

const clamp01 = (x) => Math.max(0, Math.min(1, x))
const missing = (v) => v == null || Number.isNaN(Number(v))
const NONE = { verdict: 'No data', tone: 'none', pct: null }

export function uvLevel(uv) {
  if (missing(uv)) return NONE
  const pct = clamp01(uv / 11)
  if (uv < 3) return { verdict: 'Low', tone: 'good', pct }
  if (uv < 6) return { verdict: 'Moderate', tone: 'fair', pct }
  if (uv < 8) return { verdict: 'High', tone: 'poor', pct }
  if (uv < 11) return { verdict: 'Very high', tone: 'bad', pct }
  return { verdict: 'Extreme', tone: 'bad', pct }
}

export function windLevel(mph) {
  if (missing(mph)) return NONE
  const pct = clamp01(mph / 30)
  if (mph < 10) return { verdict: 'Calm', tone: 'good', pct }
  if (mph < 15) return { verdict: 'Breezy', tone: 'fair', pct }
  if (mph < 20) return { verdict: 'Windy', tone: 'poor', pct }
  return { verdict: 'Very windy', tone: 'bad', pct }
}

export function waveLevel(ft) {
  if (missing(ft)) return NONE
  const pct = clamp01(ft / 6)
  if (ft < 2) return { verdict: 'Calm water', tone: 'good', pct }
  if (ft < 4) return { verdict: 'Choppy', tone: 'fair', pct }
  return { verdict: 'Rough', tone: 'bad', pct }
}

// Meter runs 60–90°F, the range Gulf water actually spans over a year.
export function waterLevel(f) {
  if (missing(f)) return NONE
  const pct = clamp01((f - 60) / 30)
  if (f < 68) return { verdict: 'Cold', tone: 'poor', pct }
  if (f < 75) return { verdict: 'Cool', tone: 'fair', pct }
  return { verdict: 'Warm', tone: 'good', pct }
}

export function rainLevel(chance) {
  if (missing(chance)) return NONE
  const pct = clamp01(chance / 100)
  if (chance < 20) return { verdict: 'Unlikely', tone: 'good', pct }
  if (chance < 50) return { verdict: 'Possible', tone: 'fair', pct }
  return { verdict: 'Likely', tone: 'poor', pct }
}

// Rip current comes from NWS alerts. No alert does NOT mean low risk, so it
// gets no colour and no filled steps, only the honest wording.
export function ripLevel(ripCurrent) {
  const rip = ripCurrent || {}
  if (rip.status === 'alert' && rip.risk === 'High')
    return { verdict: 'High', tone: 'bad', steps: 3 }
  if (rip.status === 'alert') return { verdict: rip.risk || 'Moderate', tone: 'poor', steps: 2 }
  if (rip.status === 'no-alert') return { verdict: 'No warning', tone: 'none', steps: 0 }
  return { verdict: 'Unavailable', tone: 'none', steps: 0 }
}

// Gauge colour follows the beach flag (the backend can cap a high score at
// Caution when live data is missing, so the label wins over the number).
export function flagTone(label) {
  return { Go: 'good', Caution: 'poor', Avoid: 'bad' }[label] || 'none'
}

// Red tide from FWC samples: four steps above "not present" (FWC's own
// categories). No recent sample or a failed feed shows no steps, never "none".
const TIDE_STEPS = { 'not-present': 0, 'very-low': 1, low: 2, medium: 3, high: 4 }
const TIDE_TONE = {
  'not-present': 'good',
  'very-low': 'poor',
  low: 'poor',
  medium: 'bad',
  high: 'bad',
}

export function redTideLevel(redTide) {
  const t = redTide || {}
  if (t.status === 'sampled' && t.level in TIDE_STEPS) {
    return { verdict: t.label, tone: TIDE_TONE[t.level], steps: TIDE_STEPS[t.level] }
  }
  return {
    verdict: t.status === 'no-recent-sample' ? 'No recent sample' : 'Unavailable',
    tone: 'none',
    steps: 0,
  }
}
