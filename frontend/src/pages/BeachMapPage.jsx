import { Link, useNavigate } from 'react-router-dom'
import useBeaches from '../hooks/useBeaches'
import BeachMap from '../components/BeachMap/BeachMap'
import StatusBadge from '../components/StatusBadge/StatusBadge'
import SavedDataNote from '../components/SavedDataNote/SavedDataNote'
import ErrorState from '../components/ErrorState/ErrorState'
import SafetyDisclaimer from '../components/SafetyDisclaimer/SafetyDisclaimer'
import { countFlags, flagFor, sortForList } from '../utils/mapStatus'
import styles from './BeachMapPage.module.css'

const TALLY = [
  { flag: 'Go', label: 'Go', className: styles.tallyGo },
  { flag: 'Caution', label: 'Caution', className: styles.tallyCaution },
  { flag: 'Avoid', label: 'Avoid', className: styles.tallyAvoid },
]

export default function BeachMapPage() {
  const navigate = useNavigate()
  const { beaches, meta, error, source, savedAt, refreshing, retry } = useBeaches()
  const counts = countFlags(beaches)
  const total = beaches ? beaches.length : 0

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Beach map</h1>
        <p className={styles.subtitle}>
          Every beach, colored by today&rsquo;s flag. Tap a pin to see it.
        </p>
      </header>

      {beaches && (
        <div className={styles.tally} aria-label="Today's flags">
          {TALLY.map((t) => (
            <span key={t.flag} className={`${styles.tallyItem} ${t.className}`}>
              <strong>{counts[t.flag]}</strong> {t.label}
            </span>
          ))}
          {counts.Unknown > 0 && (
            <span className={`${styles.tallyItem} ${styles.tallyUnknown}`}>
              <strong>{counts.Unknown}</strong> No flag yet
            </span>
          )}
          <div className={styles.bar} aria-hidden="true">
            {TALLY.map((t) =>
              counts[t.flag] ? (
                <span key={t.flag} className={t.className} style={{ flexGrow: counts[t.flag] }} />
              ) : null
            )}
            {counts.Unknown > 0 && (
              <span className={styles.tallyUnknown} style={{ flexGrow: counts.Unknown }} />
            )}
          </div>
        </div>
      )}

      <SavedDataNote
        source={source}
        savedAt={savedAt}
        refreshing={refreshing}
        error={error}
        onRetry={retry}
      />
      {error && !beaches && <ErrorState message={`Could not load beach data: ${error.message}`} />}

      <div className={styles.layout}>
        <BeachMap beaches={beaches} onOpen={(id) => navigate(`/beaches/${id}`)} />

        {beaches && (
          <nav className={styles.list} aria-label="Beaches by flag">
            <h2 className={styles.listTitle}>
              Best today <span className={styles.listCount}>{total} beaches</span>
            </h2>
            <ol>
              {sortForList(beaches).map((b) => (
                <li key={b.id}>
                  <Link to={`/beaches/${b.id}`} className={styles.row}>
                    {flagFor(b) === 'Unknown' ? (
                      <span className={styles.noFlag} role="img" aria-label="No flag yet">
                        ?
                      </span>
                    ) : (
                      <StatusBadge status={b.status} showLabel={false} />
                    )}
                    <span className={styles.rowName}>{b.name}</span>
                    <span className={styles.rowScore}>
                      {b.beachScore != null ? b.beachScore : '–'}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>

      <SafetyDisclaimer liveData={meta?.liveData} />
    </div>
  )
}
