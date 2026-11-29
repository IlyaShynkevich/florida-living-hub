import { useEffect, useRef, useState } from 'react'
import { shortHour, windowLabel } from '../../utils/timelineFormat'
import styles from './BeachDayTimeline.module.css'

const HOUR_MS = 3600 * 1000

const QUALITY_TEXT = { great: 'Great', ok: 'OK', poor: 'Poor' }

function SkyIcon({ sky }) {
  const common = {
    viewBox: '0 0 24 24',
    className: styles.sky,
    'aria-hidden': true,
    focusable: 'false',
  }
  if (sky === 'Sunny')
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4.5" className={styles.sun} />
        <path
          className={styles.rays}
          d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
        />
      </svg>
    )
  if (sky === 'Partly Cloudy')
    return (
      <svg {...common}>
        <circle cx="9" cy="9" r="3.8" className={styles.sun} />
        <path
          className={styles.cloud}
          d="M8 19h9.5a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 8 19Z"
        />
      </svg>
    )
  if (sky === 'Rainy' || sky === 'Stormy')
    return (
      <svg {...common}>
        <path
          className={styles.cloud}
          d="M6.5 15h11a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 6.5 15Z"
        />
        {sky === 'Stormy' ? (
          <path className={styles.bolt} d="M12.5 15.5 10 19.5h3l-1.5 3" />
        ) : (
          <path className={styles.drops} d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />
        )}
      </svg>
    )
  if (sky === 'Cloudy')
    return (
      <svg {...common}>
        <path
          className={styles.cloud}
          d="M6.5 18h11a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 6.5 18Z"
        />
      </svg>
    )
  return <span className={styles.skyBlank} aria-hidden="true" />
}

function hourLabel(h) {
  const parts = [`${shortHour(h.at)}:`, h.quality ? QUALITY_TEXT[h.quality] : 'no forecast']
  if (h.temp != null) parts.push(`${h.temp}°F`)
  if (h.rain != null) parts.push(`${h.rain}% rain`)
  if (h.wind != null) parts.push(`wind ${h.wind} mph`)
  if (h.uv != null) parts.push(`UV ${h.uv}`)
  if (h.reasons?.length) parts.push(`(${h.reasons.join(', ')})`)
  return parts.join(' ')
}

/**
 * Today's daylight hours as a strip of colored columns: green great, amber ok,
 * red poor. The best upcoming stretch is outlined and named in big text.
 * `now` is a prop so tests can pin the clock.
 */
export default function BeachDayTimeline({ timeline, now: nowProp }) {
  const [openedAt] = useState(() => Date.now())
  const stripRef = useRef(null)
  const now = nowProp ?? openedAt

  // On a phone the strip scrolls sideways: start it at the current hour, not at sunrise.
  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const first = strip.querySelector('[data-upcoming="true"]')
    const prev = first && first.previousElementSibling
    if (prev) strip.scrollLeft = prev.offsetLeft - strip.offsetLeft
  }, [timeline, now])

  if (!timeline || !Array.isArray(timeline.hours) || timeline.hours.length === 0) return null

  // Work out "past" here, not from the API: the data on screen can be a few hours old.
  const hours = timeline.hours.map((h) => ({
    ...h,
    past: Date.parse(h.at) + HOUR_MS <= now,
    current: Date.parse(h.at) <= now && now < Date.parse(h.at) + HOUR_MS,
  }))
  // The window was worked out when the data was fetched: drop hours that are over since.
  const current = hours.find((h) => h.current)
  const best =
    timeline.best && Date.parse(timeline.best.end) > now
      ? {
          ...timeline.best,
          start:
            current && Date.parse(timeline.best.start) < Date.parse(current.at)
              ? current.at
              : timeline.best.start,
        }
      : null
  const inBest = (h) =>
    best && Date.parse(h.at) >= Date.parse(best.start) && Date.parse(h.at) < Date.parse(best.end)
  const allPast = hours.every((h) => h.past)
  const maxRain = 100

  let headline
  if (allPast) headline = { tone: 'done', text: 'Daylight is over. Check back tomorrow.' }
  else if (best)
    headline = {
      tone: best.quality,
      text: (
        <>
          Best time today: <strong>{windowLabel(best.start, best.end)}</strong>
        </>
      ),
    }
  else headline = { tone: 'poor', text: 'No good beach hours left today.' }

  return (
    <section className={styles.card} aria-labelledby="beach-day-title">
      <div className={styles.head}>
        <h2 id="beach-day-title" className={styles.title}>
          Your beach day
        </h2>
        <ul className={styles.legend} aria-label="Colors">
          <li>
            <span className={`${styles.dot} ${styles.great}`} /> Great
          </li>
          <li>
            <span className={`${styles.dot} ${styles.ok}`} /> OK
          </li>
          <li>
            <span className={`${styles.dot} ${styles.poor}`} /> Poor
          </li>
        </ul>
      </div>

      <p
        className={`${styles.headline} ${styles[`tone_${headline.tone}`] || ''}`}
        data-testid="best-time"
      >
        {headline.text}
      </p>

      <ol className={styles.strip} aria-label="Hour by hour" ref={stripRef}>
        {hours.map((h) => (
          <li
            key={h.at}
            className={[
              styles.hour,
              h.past ? styles.past : '',
              h.current ? styles.current : '',
              inBest(h) ? styles.inBest : '',
            ].join(' ')}
            aria-label={hourLabel(h)}
            title={hourLabel(h)}
            data-quality={h.quality || 'none'}
            data-upcoming={!h.past}
          >
            <span className={styles.nowTag} aria-hidden="true">
              {h.current ? 'Now' : ''}
            </span>
            <span
              className={`${styles.bar} ${h.quality ? styles[h.quality] : styles.none}`}
              aria-hidden="true"
            />
            <SkyIcon sky={h.sky} />
            <span className={styles.temp} aria-hidden="true">
              {h.temp != null ? `${h.temp}°` : '–'}
            </span>
            <span className={styles.rainTrack} aria-hidden="true">
              <span
                className={styles.rainFill}
                style={{ height: `${Math.min(h.rain ?? 0, maxRain)}%` }}
              />
            </span>
            <span className={styles.rainText} aria-hidden="true">
              {h.rain != null && h.rain >= 20 ? `${h.rain}%` : ''}
            </span>
            <span className={styles.time} aria-hidden="true">
              {shortHour(h.at)}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.key}>
        <span className={styles.keyRain} aria-hidden="true" /> Blue bar = chance of rain
      </p>
    </section>
  )
}
