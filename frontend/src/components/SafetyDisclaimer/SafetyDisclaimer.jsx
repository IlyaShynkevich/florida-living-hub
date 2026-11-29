import { Link } from 'react-router-dom'
import styles from './SafetyDisclaimer.module.css'

/**
 * Data-provenance + safety banner.
 *
 * Condition data is deliberately mixed, and the wording says so:
 *   - LIVE: air/water temperature, wind, UV index, weather condition, waves,
 *     tides, sun times, rain chance (Open-Meteo)
 *   - LIVE: rip current statements + weather alerts (NWS)
 *   - LIVE: red tide from FWC samples (dated, may be days old)
 *
 * `liveData` is the `meta.liveData` block from /api/beaches. When the live
 * pipeline is stale or down, this banner says that outright rather than letting
 * the page imply the numbers are current.
 */
export default function SafetyDisclaimer({ showDataStatus = true, liveData = null }) {
  const status = liveData?.status ?? null

  let statusText
  let broken = false

  if (status === 'live') {
    const age = liveData.ageMinutes
    const freshness =
      age === 0 ? 'updated just now' : age === 1 ? 'updated 1 min ago' : `updated ${age} min ago`
    statusText = `Live weather, UV and water temperature from Open-Meteo (${freshness}). Rip current and alerts live from NWS. Red tide from FWC samples.`
  } else if (status === 'stale') {
    broken = true
    statusText = `Live weather feed is not refreshing – showing the last values received${
      liveData.lastSuccessAt ? ` (${new Date(liveData.lastSuccessAt).toLocaleString()})` : ''
    }. They may be out of date. Red tide from FWC samples.`
  } else if (status === 'fallback') {
    // Live data, from the National Weather Service instead of Open-Meteo. Not an error.
    statusText =
      'Live weather from the National Weather Service. UV, water temperature, waves and tides are not included in this source right now. Rip current and alerts are live from NWS. Red tide from FWC samples.'
  } else if (status === 'typical') {
    broken = true
    statusText = `Live weather is temporarily paused. Numbers shown are typical for ${liveData.typicalMonth ?? 'this month'}, not today – check a current forecast. Rip current and alerts are live from NWS.`
  } else if (status === 'unavailable') {
    broken = true
    statusText =
      'Live weather feed is unavailable – temperature, wind and UV are missing for this session. Red tide from FWC samples.'
  } else {
    // No meta from the API (e.g. still loading, or an older endpoint).
    statusText =
      'Weather, UV and water temperature are live from Open-Meteo. Rip current and alerts live from NWS. Red tide from FWC samples.'
  }

  return (
    <aside className={styles.wrapper} role="note" aria-label="Safety disclaimer">
      <p className={styles.text}>
        <strong>A planning aid, not a safety service.</strong> Conditions change fast. Follow posted
        flags, lifeguards and official warnings.{' '}
        <Link to="/safety" className={styles.more}>
          Read the full safety disclaimer
        </Link>
      </p>

      {showDataStatus && (
        <div className={`${styles.dataStatus} ${broken ? styles.dataStatusBroken : ''}`}>
          <span
            className={`${styles.dot} ${broken ? styles.dotBroken : styles.dotLive}`}
            aria-hidden="true"
          />
          <span className={styles.statusText} role={broken ? 'alert' : undefined}>
            {statusText}
          </span>
        </div>
      )}
    </aside>
  )
}
