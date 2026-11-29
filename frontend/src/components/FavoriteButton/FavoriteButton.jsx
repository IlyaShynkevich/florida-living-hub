import useFavorites from '../../hooks/useFavorites'
import styles from './FavoriteButton.module.css'

/** Heart toggle that saves a beach on this device. `variant="overlay"` sits on photos. */
export default function FavoriteButton({ beachId, beachName, variant = 'plain', className = '' }) {
  const { isFavorite, toggle } = useFavorites()
  const saved = isFavorite(beachId)
  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]} ${saved ? styles.saved : ''} ${className}`}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${beachName} from favorites` : `Save ${beachName} to favorites`}
      title={saved ? 'Saved on this device' : 'Save to favorites'}
      onClick={(e) => {
        e.stopPropagation()
        toggle(beachId)
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <svg viewBox="0 0 24 24" className={styles.heart} aria-hidden="true" focusable="false">
        <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" />
      </svg>
      {variant === 'plain' && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  )
}
