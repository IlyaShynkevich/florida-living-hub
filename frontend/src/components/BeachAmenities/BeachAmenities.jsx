import { AMENITY_ROWS as ROWS, amenityText } from '../../utils/amenities'
import styles from './BeachAmenities.module.css'

const TONE = {
  free: 'good',
  yes: 'good',
  paid: 'neutral',
  nearby: 'neutral',
  limited: 'caution',
  no: 'bad',
  unknown: 'unknown',
}

function formatChecked(iso) {
  if (!iso) return null
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export default function BeachAmenities({ amenities }) {
  if (!amenities) return null
  const checked = formatChecked(amenities.checkedOn)
  const sources = amenities.sources || []

  return (
    <section className={styles.card} aria-labelledby="amenities-title">
      <div className={styles.header}>
        <h2 id="amenities-title" className={styles.title}>
          Amenities
        </h2>
        {checked && <span className={styles.tag}>Checked {checked}</span>}
      </div>
      <p className={styles.intro}>
        From official park and county pages. “Not confirmed” means we couldn’t find it in an
        official source, not that it’s missing.
      </p>

      <ul className={styles.list}>
        {ROWS.map(({ key, label }) => {
          const item = amenityText(amenities, key)
          const text = item.text
          const tone = TONE[item.status] || 'unknown'
          return (
            <li key={key} className={styles.row}>
              <span className={styles.label}>{label}</span>
              <div className={styles.value}>
                <strong className={`${styles.status} ${styles[tone]}`}>{text}</strong>
                {item.note && <span className={styles.note}>{item.note}</span>}
              </div>
            </li>
          )
        })}
      </ul>

      {sources.length > 0 && (
        <details className={styles.sources}>
          <summary>Sources ({sources.length})</summary>
          <ul>
            {sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className={styles.footnote}>
        Fees, hours and rules change. Confirm with the park before you go.
      </p>
    </section>
  )
}
