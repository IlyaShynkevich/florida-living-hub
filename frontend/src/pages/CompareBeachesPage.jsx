import { Link, useSearchParams } from 'react-router-dom'
import useBeaches from '../hooks/useBeaches'
import BeachImage from '../components/BeachImage/BeachImage'
import ErrorState from '../components/ErrorState/ErrorState'
import SafetyDisclaimer from '../components/SafetyDisclaimer/SafetyDisclaimer'
import SavedDataNote from '../components/SavedDataNote/SavedDataNote'
import { SkeletonCardGrid } from '../components/Skeleton/Skeleton'
import { COMPARE_GROUPS, MAX_COMPARE, parseSelection } from './compareRows'
import styles from './CompareBeachesPage.module.css'

const SLOTS = ['First beach', 'Second beach', 'Third beach (optional)']

export default function CompareBeachesPage() {
  const [params, setParams] = useSearchParams()
  const { beaches, meta, loading, error, source, savedAt, refreshing, retry } = useBeaches()

  const requested = parseSelection(params.get('beaches'))
  // Ignore ids that are not real beaches (old or mistyped links).
  const selectedIds = beaches
    ? requested.filter((id) => beaches.some((b) => b.id === id))
    : requested
  const selected = beaches ? selectedIds.map((id) => beaches.find((b) => b.id === id)) : []
  // Beaches listed A to Z in the pickers, so the order itself suggests nothing.
  const options = beaches ? [...beaches].sort((a, b) => a.name.localeCompare(b.name)) : []

  const choose = (slot, id) => {
    const next = [...selectedIds]
    if (id) next[slot] = id
    else next.splice(slot, 1)
    const clean = parseSelection(next.filter(Boolean).join(','))
    setParams(clean.length ? { beaches: clean.join(',') } : {}, { replace: true })
  }

  const slotCount = Math.min(MAX_COMPARE, Math.max(2, selectedIds.length + 1))

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <span className="eyebrow">Side by side</span>
        <h1 className={styles.title}>Compare beaches</h1>
        <p className={styles.subtitle}>
          Pick two or three beaches to see today&rsquo;s facts next to each other. There is no
          ranking and no winner: the right beach depends on your day.
        </p>
      </div>

      <SafetyDisclaimer liveData={meta?.liveData} />
      <SavedDataNote
        source={source}
        savedAt={savedAt}
        refreshing={refreshing}
        error={error}
        onRetry={retry}
      />

      {loading && <SkeletonCardGrid count={3} label="Loading beaches..." />}
      {error && !beaches && <ErrorState message={`Could not load beach data: ${error.message}`} />}

      {beaches && (
        <>
          <div className={styles.pickers}>
            {Array.from({ length: slotCount }, (_, slot) => {
              const id = selectedIds[slot] || ''
              const inputId = `compare-slot-${slot}`
              return (
                <div key={slot} className={styles.picker}>
                  <label htmlFor={inputId} className={styles.pickerLabel}>
                    {SLOTS[slot]}
                  </label>
                  <select
                    id={inputId}
                    className={styles.select}
                    value={id}
                    disabled={slot > selectedIds.length}
                    onChange={(e) => choose(slot, e.target.value)}
                  >
                    <option value="">{id ? 'Remove this beach' : 'Choose a beach'}</option>
                    {options.map((b) => (
                      <option
                        key={b.id}
                        value={b.id}
                        disabled={b.id !== id && selectedIds.includes(b.id)}
                      >
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>

          {selected.length < 2 ? (
            <p className={styles.empty}>Choose at least two beaches to compare them.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table} aria-label="Beach comparison">
                <thead>
                  <tr>
                    <th scope="col" className={styles.corner}>
                      <span className="sr-only">Fact</span>
                    </th>
                    {selected.map((b) => (
                      <th key={b.id} scope="col" className={styles.beachHead}>
                        <BeachImage
                          className={styles.photo}
                          src={b.imageUrl}
                          sizes="240px"
                          alt=""
                          loading="lazy"
                          fallbackSrc="/images/placeholder-beach.svg"
                        />
                        <Link to={`/beaches/${b.id}`} className={styles.beachName}>
                          {b.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                {COMPARE_GROUPS.map((group) => (
                  <tbody key={group.title}>
                    <tr className={styles.groupRow}>
                      <th scope="colgroup" colSpan={selected.length + 1}>
                        {group.title}
                      </th>
                    </tr>
                    {group.rows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row" className={styles.rowLabel}>
                          {row.label}
                        </th>
                        {selected.map((b) => (
                          <td key={b.id} className={styles.cell}>
                            {row.value(b)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          )}

          <p className={styles.footnote}>
            Weather and alerts are live when available; red tide is still demo data. Amenities come
            from official park pages, and &ldquo;Not confirmed&rdquo; means we could not find it
            there. Always check official local sources before swimming.
          </p>
        </>
      )}
    </div>
  )
}
