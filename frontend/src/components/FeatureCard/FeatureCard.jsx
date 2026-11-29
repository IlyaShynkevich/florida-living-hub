import { Link } from 'react-router-dom'
import styles from './FeatureCard.module.css'

// The whole card is one link, so the click target is large and the action
// text says exactly where it goes. `tone` picks one brand accent per card
// (icon tile, top edge and action text) so the cards are easy to tell apart.
export default function FeatureCard({ title, description, action, to, icon: Icon, tone = 'blue' }) {
  return (
    <Link to={to} className={`${styles.card} ${styles[tone] || ''}`}>
      {Icon && (
        <span className={styles.iconTile}>
          <Icon size={22} />
        </span>
      )}
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      <span className={styles.cta}>{action} &rarr;</span>
    </Link>
  )
}
