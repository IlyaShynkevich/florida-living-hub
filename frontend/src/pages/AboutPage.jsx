import { Link } from 'react-router-dom'
import Roadmap from '../components/Roadmap/Roadmap'
import styles from './AboutPage.module.css'

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>About Florida Living Hub</h1>
        <p className={styles.lede}>
          A beach day planner for Florida&rsquo;s Gulf Coast. It answers one question: which beach
          should I go to today, and what should I watch out for? We start with beaches and plan to
          grow into a guide for visitors, new residents and locals.
        </p>
      </div>

      <section id="roadmap" className={styles.planSection} aria-labelledby="plan-title">
        <h2 id="plan-title" className={styles.sectionTitle}>
          What works now and what&rsquo;s next
        </h2>
        <Roadmap />
      </section>

      <section className={styles.section} aria-labelledby="data-title">
        <h2 id="data-title" className={styles.sectionTitle}>
          Where the data comes from
        </h2>
        <p>
          Air and water temperature, wind, UV, weather, waves, tide times, sunrise, sunset and rain
          chance come from the Open-Meteo forecast and marine APIs, refreshed every 60 minutes. Rip
          current statements and weather alerts come from the National Weather Service, checked
          every 15 minutes. Red tide comes from FWC (Florida Fish and Wildlife) water samples near
          each beach from the last two weeks, shown with the sample date. Utility costs are
          estimates.
        </p>
        <p>
          Nothing here replaces official warnings. Check posted beach flags and local sources before
          swimming. <Link to="/safety">Beach safety</Link>
        </p>
      </section>
    </div>
  )
}
