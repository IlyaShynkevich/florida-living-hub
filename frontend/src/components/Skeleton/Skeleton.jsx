import styles from './Skeleton.module.css'

// Placeholder shapes shown while content loads, so the page keeps its layout
// instead of jumping when data arrives. `label` is read out to screen readers.

export function SkeletonBlock({ className = '', style, dark = false }) {
  return (
    <span
      className={`${styles.block} ${dark ? styles.dark : ''} ${className}`}
      style={style}
      aria-hidden="true"
    />
  )
}

function SkeletonCard() {
  return (
    <div className={styles.card} aria-hidden="true">
      <SkeletonBlock className={styles.cardImage} />
      <SkeletonBlock className={styles.cardLine} style={{ width: '60%', height: '1.2rem' }} />
      <SkeletonBlock className={styles.cardLine} style={{ width: '85%' }} />
      <SkeletonBlock className={styles.cardLine} style={{ width: '70%' }} />
    </div>
  )
}

/** A grid of beach-card placeholders (Beach Finder). */
export function SkeletonCardGrid({ count = 6, label = 'Loading...' }) {
  return (
    <div role="status" className={styles.gridWrap}>
      <span className="sr-only">{label}</span>
      <div className={styles.grid}>
        {Array.from({ length: count }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}

/** A generic page placeholder: title, picture, a few lines of text. */
export function SkeletonPage({ label = 'Loading...' }) {
  return (
    <div className={styles.page} role="status">
      <span className="sr-only">{label}</span>
      <SkeletonBlock className={styles.title} />
      <SkeletonBlock className={styles.line} style={{ width: '90%' }} />
      <SkeletonBlock className={styles.line} style={{ width: '75%' }} />
      <SkeletonBlock className={styles.hero} />
      <SkeletonBlock className={styles.line} style={{ width: '85%' }} />
      <SkeletonBlock className={styles.line} style={{ width: '60%' }} />
    </div>
  )
}
