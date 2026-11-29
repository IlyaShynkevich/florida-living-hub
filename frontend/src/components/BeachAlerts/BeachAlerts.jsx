import { formatBeachDateTime } from '../../utils/formatTime'
import styles from './BeachAlerts.module.css'

const LEVEL = { Extreme: 'severe', Severe: 'severe', Moderate: 'moderate', Minor: 'minor' }

/**
 * Active National Weather Service alerts for this beach.
 * Renders nothing when there are none, and says so plainly when the feed is down.
 */
export default function BeachAlerts({ alerts = [], status }) {
  if (status === 'unavailable') {
    return (
      <div className={`${styles.banner} ${styles.moderate}`} role="alert">
        <strong>Weather alerts could not be checked right now.</strong> Check the NWS link under
        “Check before you go” before heading out.
      </div>
    )
  }
  if (!alerts.length) return null

  return (
    <section className={styles.wrapper} aria-label="Active weather alerts">
      {alerts.map((a) => (
        <details
          key={a.id || a.event}
          className={`${styles.banner} ${styles[LEVEL[a.severity] || 'minor']}`}
        >
          <summary className={styles.summary}>
            <span className={styles.event}>⚠️ {a.event}</span>
            {a.ends && <span className={styles.until}>until {formatBeachDateTime(a.ends)}</span>}
          </summary>
          {a.headline && <p className={styles.headline}>{a.headline}</p>}
          {a.instruction && (
            <p className={styles.body}>
              <strong>What to do:</strong> {a.instruction}
            </p>
          )}
          {a.description && <p className={styles.body}>{a.description}</p>}
          <p className={styles.source}>Source: {a.sender}</p>
        </details>
      ))}
      {status === 'stale' && (
        <p className={styles.stale}>Alerts may be out of date – the NWS feed is not refreshing.</p>
      )}
    </section>
  )
}
