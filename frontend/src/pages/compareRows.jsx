import StatusBadge from '../components/StatusBadge/StatusBadge'
import { redTideRank, redTideView } from '../utils/redTide'
import { formatBeachTime, formatBeachDateTime } from '../utils/formatTime'
import { AMENITY_ROWS, amenityText } from '../utils/amenities'

// What the comparison shows, row by row, from the same data the rest of the
// site uses. Rows that can be compared have `rank(beach)`: a number where
// bigger is better for a typical beach day, or null when unknown. In each such
// row the best beach is marked "better" (green) and the worst "worse" (red).
// Rows without `rank` (sun times, notes) are never marked.

export const MAX_COMPARE = 3

/** Beach ids from ?beaches=a,b,c, without duplicates, at most 3. */
export function parseSelection(param) {
  const ids = (param || '').split(',').filter(Boolean)
  return [...new Set(ids)].slice(0, MAX_COMPARE)
}

const NA = 'Not available'

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const lower = (v) => (num(v) === null ? null : -v)
const scale = (map) => (v) => (v in map ? map[v] : null)
const FLAG_RANK = scale({ Go: 2, Caution: 1, Avoid: 0 })
const PARKING_RANK = scale({ Easy: 2, Moderate: 1, Difficult: 0 })
const RIP_RANK = { 'no-alert': 2, Moderate: 1, High: 0 }
// Amenities: more is better. "unknown" is never marked.
const AMENITY_RANK = {
  parking: { free: 2, paid: 1 },
  food: { yes: 2, nearby: 1, no: 0 },
  default: { yes: 2, nearby: 1, limited: 1, no: 0 },
}

function ripRank(b) {
  const rc = b.ripCurrent
  if (!rc || rc.status === 'unavailable') return null
  if (rc.status === 'no-alert') return RIP_RANK['no-alert']
  return RIP_RANK[rc.risk] ?? null
}

function alertsRank(b) {
  if (b.alertsStatus === 'unavailable' || !Array.isArray(b.alerts)) return null
  return -b.alerts.length
}

/**
 * Marks for one row: 'better', 'worse' or null per beach. Only when at least
 * two beaches have a value and they are not all equal. Ties share the mark.
 */
export function rowMarks(row, beaches) {
  if (!row.rank) return beaches.map(() => null)
  const values = beaches.map((b) => {
    const v = row.rank(b)
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  })
  const known = values.filter((v) => v !== null)
  if (known.length < 2) return values.map(() => null)
  const best = Math.max(...known)
  const worst = Math.min(...known)
  if (best === worst) return values.map(() => null)
  return values.map((v) =>
    v === null ? null : v === best ? 'better' : v === worst ? 'worse' : null
  )
}

/** How many rows each beach is better / worse in. */
export function summarize(beaches) {
  const totals = beaches.map(() => ({ better: 0, worse: 0 }))
  for (const group of COMPARE_GROUPS) {
    for (const row of group.rows) {
      rowMarks(row, beaches).forEach((m, i) => {
        if (m) totals[i][m] += 1
      })
    }
  }
  return totals
}

function withUnit(value, unit) {
  return value === null || value === undefined ? NA : `${value}${unit}`
}

function tide(t) {
  if (!t) return NA
  const height = typeof t.heightFt === 'number' ? ` (${t.heightFt} ft)` : ''
  return `${formatBeachDateTime(t.at)}${height}`
}

function alertsText(beach) {
  if (beach.alertsStatus === 'unavailable') return NA
  const list = beach.alerts || []
  if (list.length === 0) return 'None'
  return [...new Set(list.map((a) => a.event))].join(', ')
}

export const COMPARE_GROUPS = [
  {
    title: 'Today',
    rows: [
      {
        label: 'Beach flag',
        rank: (b) => FLAG_RANK(b.status),
        value: (b) => (b.status ? <StatusBadge status={b.status} /> : 'No flag yet'),
      },
      {
        label: 'Beach Day Score',
        rank: (b) => num(b.beachScore),
        value: (b) => (typeof b.beachScore === 'number' ? `${b.beachScore} / 100` : NA),
      },
      { label: 'Weather', value: (b) => b.weatherCondition || NA },
      {
        label: 'Air temperature',
        rank: (b) => (num(b.airTemperature) === null ? null : -Math.abs(b.airTemperature - 82)),
        value: (b) => withUnit(b.airTemperature, '°F'),
      },
      {
        label: 'Water temperature',
        rank: (b) => num(b.waterTemperature),
        value: (b) => withUnit(b.waterTemperature, '°F'),
      },
      {
        label: 'Wind',
        rank: (b) => lower(b.windSpeed),
        value: (b) => withUnit(b.windSpeed, ' mph'),
      },
      { label: 'UV index', rank: (b) => lower(b.uvIndex), value: (b) => withUnit(b.uvIndex, '') },
      {
        label: 'Waves',
        rank: (b) => lower(b.waveHeightFt),
        value: (b) => withUnit(b.waveHeightFt, ' ft'),
      },
      {
        label: 'Rain chance, rest of day',
        rank: (b) => lower(b.rainChanceRestOfDay),
        value: (b) => withUnit(b.rainChanceRestOfDay, '%'),
      },
      { label: 'Rip current (NWS)', rank: ripRank, value: (b) => b.ripCurrent?.label || NA },
      { label: 'Weather alerts (NWS)', rank: alertsRank, value: alertsText },
      {
        label: 'Red tide (FWC)',
        rank: (b) => (redTideRank(b) === null ? null : -redTideRank(b)),
        value: (b) => redTideView(b.redTide).short,
      },
    ],
  },
  {
    title: 'Sun and tides',
    rows: [
      {
        label: 'Sunrise',
        value: (b) => (b.today?.sunrise ? formatBeachTime(b.today.sunrise) : NA),
      },
      { label: 'Sunset', value: (b) => (b.today?.sunset ? formatBeachTime(b.today.sunset) : NA) },
      { label: 'Next high tide', value: (b) => tide(b.today?.nextHighTide) },
      { label: 'Next low tide', value: (b) => tide(b.today?.nextLowTide) },
    ],
  },
  {
    title: 'Getting there',
    rows: [
      { label: 'Area', value: (b) => `${b.cityOrArea}, ${b.region}` },
      {
        label: 'Parking difficulty',
        rank: (b) => PARKING_RANK(b.parkingDifficulty),
        value: (b) => b.parkingDifficulty || NA,
      },
      { label: 'Parking notes', value: (b) => b.parkingNotes || NA },
    ],
  },
  {
    title: 'Amenities',
    rows: AMENITY_ROWS.map(({ key, label }) => ({
      label,
      rank: (b) => {
        const status = b.amenities?.[key]?.status
        const map = AMENITY_RANK[key] || AMENITY_RANK.default
        return status in map ? map[status] : null
      },
      value: (b) => {
        const a = amenityText(b.amenities, key)
        return a.note ? (
          <>
            <strong>{a.text}</strong>
            <span className="compare-note">{a.note}</span>
          </>
        ) : (
          <strong>{a.text}</strong>
        )
      },
    })),
  },
  {
    title: 'Good for',
    rows: [
      { label: 'Good for', value: (b) => (b.bestFor?.length ? b.bestFor.join(', ') : NA) },
      {
        label: 'Family friendly',
        rank: (b) => (b.familyFriendly ? 1 : 0),
        value: (b) => (b.familyFriendly ? 'Yes' : 'Not listed'),
      },
    ],
  },
]
