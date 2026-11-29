import { calcBestTimeToGo } from '../../utils/bestTimeToGo'
import { formatBeachTime } from '../../utils/formatTime'
import styles from './BestTimeToGo.module.css'

const ICON = { good: '🌅', 'mild-caution': '🕐', caution: '⚠️', avoid: '⛔' }

export default function BestTimeToGo({
  uvIndex,
  heatRisk,
  weatherCondition,
  rainOutlook,
  sunset,
  ripCurrentRisk,
}) {
  const result = calcBestTimeToGo({ uvIndex, heatRisk, weatherCondition })
  const wet = rainOutlook?.wetWindow
  // Only add the rain note when the main verdict isn't already about rain/storms.
  const showRain = wet && result.severity !== 'avoid' && weatherCondition !== 'Rainy'

  return (
    <section
      className={`${styles.card} ${styles[result.severity]}`}
      data-severity={result.severity}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>Best Time To Go</h2>
        <span className={styles.demoTag}>Based on live UV, heat &amp; rain</span>
      </div>

      <div className={styles.windowRow}>
        <span className={styles.icon} aria-hidden="true">
          {ICON[result.severity]}
        </span>
        <span className={styles.window}>{result.window}</span>
      </div>

      <p className={styles.reason}>{result.reason}</p>

      {ripCurrentRisk === 'High' && (
        <p className={styles.reason}>
          🚩 NWS rip current warning in effect – fine for the sand, but stay out of the water.
        </p>
      )}
      {showRain && (
        <p className={styles.reason}>
          🌧️ Rain chance climbs to {wet.peakChance}% from {formatBeachTime(wet.start)} to{' '}
          {formatBeachTime(wet.end)} – plan to be off the sand before then. Leave at the first
          thunder.
        </p>
      )}
      {sunset && <p className={styles.reason}>🌇 Sunset today is at {formatBeachTime(sunset)}.</p>}

      <div className={styles.tip}>
        <span className={styles.tipLabel}>Tip</span>
        <span className={styles.tipText}>{result.tip}</span>
      </div>

      <p className={styles.footer}>
        Guidance derived from live Open-Meteo UV, temperature and hourly rain chance – not an
        official advisory. Verify conditions before visiting.
      </p>
    </section>
  )
}
