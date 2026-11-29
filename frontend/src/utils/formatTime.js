// All beaches are in Florida's Eastern time zone. Times from the API are UTC
// ISO strings; always show them as local beach time, whatever the viewer's
// own device zone is.
const BEACH_TZ = 'America/New_York'

export function formatBeachTime(iso) {
  if (!iso) return '–'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '–'
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: BEACH_TZ })
}

export function formatBeachDateTime(iso) {
  if (!iso) return '–'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '–'
  return d.toLocaleString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: BEACH_TZ,
  })
}
