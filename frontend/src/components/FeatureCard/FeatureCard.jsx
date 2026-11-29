import { Link } from 'react-router-dom'
import styles from './FeatureCard.module.css'

// The whole card is one link, so the click target is large and the action
// text says exactly where it goes.
export default function FeatureCard({ title, description, action, to }) {
  return (
    <Link to={to} className={styles.card}>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      <span className={styles.cta}>{action} &rarr;</span>
    </Link>
  )
}
