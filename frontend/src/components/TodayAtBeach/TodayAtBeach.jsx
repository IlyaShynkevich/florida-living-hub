import { formatBeachTime } from '../../utils/formatTime'
import styles from './TodayAtBeach.module.css'

/**
 * Sun, waves, tides and rain for today – all live from Open-Meteo.
 * Missing values show as "–", never as an estimate.
 */
export default function TodayAtBeach({ today }) {
  if (!today) {
    return (
      <section className={styles.card}>
        <div className={styles.header}>
          <h2 className={styles.title}>Today at the Beach</h2>
          <span className={styles.tag}>Live · Open-Meteo</span>
        </div>
        <p className={styles.empty} role="alert">
          Live sun, wave and tide data is unavailable right now. Check the official sources below.
        </p>
      </section>
    )
  }

  const rain = today.rainOutlook || {}
  const waves =
    today.waveHeightFt == null
      ? '–'
      : `${today.waveHeightFt} ft${today.wavePeriodSeconds ? ` · every ${today.wavePeriodSeconds}s` : ''}`

  const items = [
    { icon: '🌅', label: 'Sunrise', value: formatBeachTime(today.sunrise) },
    { icon: '🌇', label: 'Sunset', value: formatBeachTime(today.sunset) },
    { icon: '🌊', label: 'Waves', value: waves },
    {
      icon: '⬆️',
      label: 'Next high tide',
      value: today.nextHighTide ? `${formatBeachTime(today.nextHighTide.at)}` : '–',
    },
    {
      icon: '⬇️',
      label: 'Next low tide',
      value: today.nextLowTide ? `${formatBeachTime(today.nextLowTide.at)}` : '–',
    },
    {
      icon: '🌧️',
      label: 'Rain chance (rest of day)',
      value: rain.maxChanceRestOfDay == null ? '–' : `${rain.maxChanceRestOfDay}%`,
    },
    { icon: '☀️', label: 'Peak UV today', value: today.uvIndexMax ?? '–' },
  ]

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}>Today at the Beach</h2>
        <span className={styles.tag}>Live · Open-Meteo</span>
      </div>

      <ul className={styles.grid}>
        {items.map((it) => (
          <li key={it.label} className={styles.item}>
            <span className={styles.icon} aria-hidden="true">
              {it.icon}
            </span>
            <span className={styles.label}>{it.label}</span>
            <strong className={`${styles.value} tnum`}>{it.value}</strong>
          </li>
        ))}
      </ul>

      <p className={styles.footer}>
        Tide times are model estimates from Open-Meteo sea level data, accurate to roughly an hour.
        Not for boating or navigation – use NOAA tide tables for that.
      </p>
    </section>
  )
}
