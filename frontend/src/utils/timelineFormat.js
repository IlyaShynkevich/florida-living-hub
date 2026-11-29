// Hour labels for the beach day timeline, always in beach (Eastern) time.
const BEACH_TZ = 'America/New_York'

/** "9a", "12p" – short hour labels for the strip. */
export function shortHour(iso) {
  const h = Number(
    new Date(iso).toLocaleString('en-US', { timeZone: BEACH_TZ, hour: 'numeric', hourCycle: 'h23' })
  )
  const suffix = h < 12 ? 'a' : 'p'
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`
}

/** "11 am – 2 pm" */
export function windowLabel(start, end) {
  const fmt = (iso) =>
    new Date(iso)
      .toLocaleString('en-US', { timeZone: BEACH_TZ, hour: 'numeric' })
      .replace('AM', 'am')
      .replace('PM', 'pm')
  return `${fmt(start)} – ${fmt(end)}`
}
