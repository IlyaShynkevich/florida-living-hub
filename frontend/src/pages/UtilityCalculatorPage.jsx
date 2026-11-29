import UtilityCalculator from '../components/UtilityCalculator/UtilityCalculator'
import styles from './UtilityCalculatorPage.module.css'

export default function UtilityCalculatorPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Florida utility costs</h1>
        <p className={styles.subtitle}>
          A rough monthly estimate for electricity, water and internet, for anyone renting, moving
          or staying a while. Real bills depend on the provider, season, home size and usage.
        </p>
      </div>

      <UtilityCalculator />
    </div>
  )
}
