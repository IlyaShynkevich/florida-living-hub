// How a beach's red tide reading (from FWC samples, see backend
// services/redTideService.js) is shown. Never guesses: no sample nearby is
// "No recent sample", a failed feed is "Unavailable".

const LEVEL_TONE = {
  'not-present': 'good',
  'very-low': 'caution',
  low: 'caution',
  medium: 'danger',
  high: 'danger',
}

const LEVEL_RANK = { 'not-present': 0, 'very-low': 1, low: 2, medium: 3, high: 4 }

/** "2026-11-16" -> "Nov 16". The date is FWC's sample date, not a local time. */
export function sampleDate(isoDay) {
  if (!isoDay) return ''
  const d = new Date(`${isoDay}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/**
 * { short, tone, detail } for a beach's `redTide` block.
 * tone: 'good' | 'caution' | 'danger' | 'none'
 */
export function redTideView(redTide) {
  if (!redTide || redTide.status === 'unavailable') {
    return {
      short: 'Unavailable',
      tone: 'none',
      detail: 'FWC red tide data could not be loaded. Check FWC before you go.',
    }
  }
  if (redTide.status === 'no-recent-sample') {
    return {
      short: 'No recent sample',
      tone: 'none',
      detail: 'FWC has no sample within 5 miles from the last two weeks. Check FWC before you go.',
    }
  }
  const where = redTide.location ? ` at ${redTide.location}` : ''
  return {
    short: redTide.label,
    tone: LEVEL_TONE[redTide.level] || 'none',
    detail: `FWC sample from ${sampleDate(redTide.sampledOn)}${where}.`,
  }
}

/** For comparisons: lower is better, null when unknown. */
export function redTideRank(beach) {
  const level = beach?.redTide?.status === 'sampled' ? beach.redTide.level : null
  return level in LEVEL_RANK ? LEVEL_RANK[level] : null
}
