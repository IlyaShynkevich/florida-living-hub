import StatusBadge from '../components/StatusBadge/StatusBadge'
import { formatBeachTime, formatBeachDateTime } from '../utils/formatTime'
import { AMENITY_ROWS, amenityText } from '../utils/amenities'

// What the comparison shows, row by row. Every row is a plain fact from the
// same data the rest of the site uses. Nothing here ranks beaches, highlights
// a "best" value or picks a winner: what matters depends on the visitor's day.

export const MAX_COMPARE = 3

/** Beach ids from ?beaches=a,b,c, without duplicates, at most 3. */
export function parseSelection(param) {
  const ids = (param || '').split(',').filter(Boolean)
  return [...new Set(ids)].slice(0, MAX_COMPARE)
}

const NA = 'Not available'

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
        value: (b) => (b.status ? <StatusBadge status={b.status} /> : 'No flag yet'),
      },
      {
        label: 'Beach Day Score',
        value: (b) => (typeof b.beachScore === 'number' ? `${b.beachScore} / 100` : NA),
      },
      { label: 'Weather', value: (b) => b.weatherCondition || NA },
      { label: 'Air temperature', value: (b) => withUnit(b.airTemperature, '°F') },
      { label: 'Water temperature', value: (b) => withUnit(b.waterTemperature, '°F') },
      { label: 'Wind', value: (b) => withUnit(b.windSpeed, ' mph') },
      { label: 'UV index', value: (b) => withUnit(b.uvIndex, '') },
      { label: 'Waves', value: (b) => withUnit(b.waveHeightFt, ' ft') },
      { label: 'Rain chance, rest of day', value: (b) => withUnit(b.rainChanceRestOfDay, '%') },
      { label: 'Rip current (NWS)', value: (b) => b.ripCurrent?.label || NA },
      { label: 'Weather alerts (NWS)', value: alertsText },
      { label: 'Red tide (demo data)', value: (b) => b.redTideStatus || NA },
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
      { label: 'Parking difficulty', value: (b) => b.parkingDifficulty || NA },
      { label: 'Parking notes', value: (b) => b.parkingNotes || NA },
    ],
  },
  {
    title: 'Amenities',
    rows: AMENITY_ROWS.map(({ key, label }) => ({
      label,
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
      { label: 'Family friendly', value: (b) => (b.familyFriendly ? 'Yes' : 'Not listed') },
    ],
  },
]
