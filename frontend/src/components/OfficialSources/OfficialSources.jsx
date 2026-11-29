import styles from './OfficialSources.module.css'

/** Free, official places to double-check conditions. Links open in a new tab. */
export default function OfficialSources({ sources = [] }) {
  if (!sources.length) return null
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Check Before You Go</h2>
      <p className={styles.intro}>Official, free sources for the things this page can’t promise.</p>
      <ul className={styles.list}>
        {sources.map((s) => (
          <li key={s.url} className={styles.item}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
              {s.label} ↗
            </a>
            <span className={styles.covers}>{s.covers}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
