import { Link } from 'react-router-dom'
import LegalBody from '../components/LegalBody/LegalBody'
import styles from './LegalPage.module.css'

const UPDATED = 'November 29, 2026'

export default function SafetyPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Beach safety disclaimer</h1>
        <p className={styles.lede}>
          Florida Living Hub helps you plan. It cannot tell you whether the water is safe right now.
        </p>
        <p className={styles.updated}>Last updated: {UPDATED}</p>
      </div>

      <LegalBody>
        <div className={styles.callout} role="note">
          <strong>In an emergency, call 911.</strong> If someone is caught in a rip current,
          don&rsquo;t swim in after them. Call a lifeguard or 911 and throw them something that
          floats.
        </div>

        <section className={styles.section}>
          <h2>Conditions change fast</h2>
          <p>
            Rip currents, storms, lightning, red tide, jellyfish and high surf can appear within
            minutes. Our data can be delayed by up to an hour or more, or may be missing. A
            &ldquo;Great&rdquo; score or a green status here does <strong>not</strong> mean it is
            safe to swim.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Always follow what&rsquo;s on the beach</h2>
          <ul>
            <li>Posted beach warning flags (double red means the water is closed to the public)</li>
            <li>Lifeguard instructions; swim near a lifeguard when you can</li>
            <li>County, city and state beach closures and health advisories</li>
            <li>National Weather Service warnings and rip current statements</li>
          </ul>
          <p>If anything official disagrees with this site, the official source wins.</p>
        </section>

        <section className={styles.section}>
          <h2>What our data is, and isn&rsquo;t</h2>
          <ul>
            <li>
              Weather, UV, water temperature, waves and tides come from Open-Meteo forecasts and
              models.
            </li>
            <li>Rip current and weather alerts come from the National Weather Service.</li>
            <li>
              When live data is down, we may show typical conditions for the month, clearly
              labelled.
            </li>
            <li>
              Red tide comes from FWC water samples near each beach, shown with the sample date.
              Samples are not daily, so check FWC for the latest reports.
            </li>
            <li>
              We do not have live lifeguard, water-quality, bacteria, shark or jellyfish data.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2>Your decision</h2>
          <p>
            You are responsible for your own safety and the safety of anyone with you, especially
            children and weak swimmers. Use this site as one input, never the only one. See our{' '}
            <Link to="/terms">Terms of Use</Link> for more.
          </p>
        </section>
      </LegalBody>
    </div>
  )
}
