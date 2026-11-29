import { formatAge } from '../../utils/formatAge'
import styles from './SavedDataNote.module.css'

/**
 * Says plainly when the beaches on screen are a saved copy, not live data:
 * how old it is, and whether live data is on its way or failed to load.
 * Renders nothing for live data.
 */
export default function SavedDataNote({ source, savedAt, refreshing, error, onRetry, dark }) {
  if (source !== 'saved' || !savedAt) return null
  return (
    <p className={`${styles.note} ${dark ? styles.dark : ''}`} role="status">
      <span>
        Saved conditions from {formatAge(savedAt)}.{' '}
        {refreshing ? 'Getting live data…' : error ? 'Live data could not load.' : ''}
      </span>
      {!refreshing && error && onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Try again
        </button>
      )}
    </p>
  )
}
