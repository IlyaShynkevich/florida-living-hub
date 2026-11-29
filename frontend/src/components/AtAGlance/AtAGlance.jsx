import StatusBadge from '../StatusBadge/StatusBadge'
import {
  flagTone,
  rainLevel,
  redTideLevel,
  ripLevel,
  uvLevel,
  waterLevel,
  waveLevel,
  windLevel,
} from '../../utils/glance'
import { redTideView } from '../../utils/redTide'
import styles from './AtAGlance.module.css'

/*
 * The beach page's first screen: today's answer as a gauge, then six meters.
 * People decide by looking, so every number gets a position on a scale and a
 * plain word (Calm, Choppy, High). Colour is never the only signal: the word
 * is always there too (WCAG 1.4.1). Details and reasons stay further down.
 */

const SOURCE = {
  'backup-weather': 'Weather live from the National Weather Service',
  'last-known': 'Last known weather reading',
}

// Half-circle gauge. pathLength=100 lets the score be the dash length.
function ScoreGauge({ score, tone }) {
  const arc = 'M 10 60 A 50 50 0 0 1 110 60'
  return (
    <div className={styles.gauge}>
      <svg viewBox="0 0 120 66" aria-hidden="true" focusable="false">
        <path d={arc} className={styles.gaugeTrack} pathLength="100" />
        {score != null && (
          <path
            d={arc}
            className={`${styles.gaugeFill} ${styles[tone]}`}
            pathLength="100"
            strokeDasharray={`${Math.max(0, Math.min(100, score))} 100`}
          />
        )}
      </svg>
      <div className={styles.gaugeValue}>
        <span className={`${styles.gaugeNumber} tnum`}>{score ?? '–'}</span>
      </div>
      <div className={styles.gaugeCaption}>
        {score != null ? 'Beach score of 100' : 'No score yet'}
      </div>
    </div>
  )
}

function Meter({ label, value, level }) {
  return (
    <li className={styles.meter}>
      <span className={styles.meterLabel}>{label}</span>
      <strong className={`${styles.meterValue} tnum`}>{value}</strong>
      <span className={`${styles.verdict} ${styles[level.tone]}`}>{level.verdict}</span>
      <span className={styles.track} aria-hidden="true">
        {level.pct != null && (
          <span
            className={`${styles.fill} ${styles[level.tone]}`}
            style={{ width: `${Math.max(4, level.pct * 100)}%` }}
          />
        )}
      </span>
    </li>
  )
}

// Rip current has three NWS steps, not a continuous number.
function RipMeter({ level }) {
  return (
    <li className={styles.meter}>
      <span className={styles.meterLabel}>Rip current</span>
      <strong className={styles.meterValue}>{level.verdict}</strong>
      <span className={`${styles.verdict} ${styles[level.tone]}`}>
        {level.steps === 3
          ? 'Stay out of the water'
          : level.steps === 2
            ? 'Swim with care'
            : 'Check the flags'}
      </span>
      <span className={styles.steps} aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`${styles.step} ${n <= level.steps ? styles[level.tone] : ''}`}
          />
        ))}
      </span>
    </li>
  )
}

// Red tide spans the full row: a word, the sample date, and four FWC steps.
function RedTideMeter({ redTide }) {
  const level = redTideLevel(redTide)
  return (
    <li className={`${styles.meter} ${styles.wide}`}>
      <span className={styles.meterLabel}>Red tide</span>
      <strong className={styles.meterValue}>{level.verdict}</strong>
      <span className={styles.tideNote}>{redTideView(redTide).detail}</span>
      <span className={`${styles.steps} ${styles.steps4}`} aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={`${styles.step} ${n <= level.steps ? styles[level.tone] : ''}`}
          />
        ))}
      </span>
    </li>
  )
}

const fmt = (v, unit) => (v == null ? '–' : `${v}${unit}`)

export default function AtAGlance({ beach }) {
  const rec = beach.recommendation || {}
  const tone = flagTone(rec.label || beach.status)
  const reason = rec.warnings?.[0] || rec.explanation
  const rain = beach.today?.rainOutlook?.maxChanceRestOfDay ?? beach.rainChanceRestOfDay
  const waves = beach.today?.waveHeightFt ?? beach.waveHeightFt
  const sky = [
    beach.weatherCondition,
    beach.airTemperature != null && `${beach.airTemperature}°F air`,
  ]
    .filter(Boolean)
    .join(', ')
  const source =
    beach.dataStatus === 'typical'
      ? `Typical for ${beach.typicalMonth}, not today`
      : (SOURCE[beach.dataStatus] ?? 'Weather live from Open-Meteo')

  return (
    <section className={styles.card} aria-labelledby="glance-title">
      <h2 id="glance-title" className="sr-only">
        Today at a glance
      </h2>

      <div className={styles.answer}>
        <ScoreGauge score={rec.score ?? null} tone={tone} />
        <div className={styles.answerText}>
          <div className={styles.flagRow}>
            <StatusBadge status={rec.label || beach.status} />
            {sky && <span className={styles.sky}>{sky}</span>}
          </div>
          {reason && <p className={styles.reason}>{reason}</p>}
          {rec.score == null && <p className={styles.reason}>Waiting for live weather</p>}
        </div>
      </div>

      <ul className={styles.meters} aria-label="Today's conditions">
        <RipMeter level={ripLevel(beach.ripCurrent)} />
        <Meter label="UV index" value={fmt(beach.uvIndex, '')} level={uvLevel(beach.uvIndex)} />
        <Meter
          label="Wind"
          value={fmt(beach.windSpeed, ' mph')}
          level={windLevel(beach.windSpeed)}
        />
        <Meter label="Waves" value={fmt(waves, ' ft')} level={waveLevel(waves)} />
        <Meter
          label="Water"
          value={fmt(beach.waterTemperature, '°F')}
          level={waterLevel(beach.waterTemperature)}
        />
        <Meter label="Rain, rest of day" value={fmt(rain, '%')} level={rainLevel(rain)} />
        <RedTideMeter redTide={beach.redTide} />
      </ul>

      <p className={styles.source}>
        {source}. Rip current from NWS alerts. Red tide from FWC samples.
      </p>
      {beach.liveDataError && (
        <p className={styles.dataError} role="alert">
          {beach.liveDataError}
          {['degraded', 'unavailable', 'backup-weather'].includes(beach.dataStatus) &&
            ' Missing values are shown as “–” rather than estimated.'}
        </p>
      )}
    </section>
  )
}
