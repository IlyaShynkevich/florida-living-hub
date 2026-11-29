import { Link } from 'react-router-dom'
import FeatureCard from '../components/FeatureCard/FeatureCard'
import HeroBeachSwitcher from '../components/HeroBeachSwitcher/HeroBeachSwitcher'
import styles from './HomePage.module.css'

// Each card goes to a different page. Three choices, each named for what you
// get there, so the home page is a map of the site and not a feature list.
const features = [
  {
    title: 'Beach Finder',
    description:
      "All 17 Gulf Coast beaches with today's flag, weather, UV, rip current alerts and parking notes.",
    action: 'Open Beach Finder',
    to: '/beach-finder',
  },
  {
    title: 'Compare beaches',
    description:
      'Put two or three beaches side by side. Green and red show which one is better today, row by row.',
    action: 'Compare beaches',
    to: '/compare',
  },
  {
    title: 'Utility costs',
    description:
      'Estimate monthly electricity, water and internet bills for Florida cities. Demo estimates for now.',
    action: 'Estimate costs',
    to: '/calculator',
  },
]

export default function HomePage() {
  return (
    <div className={styles.page}>
      {/* ---------- Hero: live beach switcher ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <HeroBeachSwitcher />
        </div>

        <svg
          className={styles.heroWave}
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 60 C 240 110 480 110 720 70 C 960 30 1200 30 1440 62 L 1440 110 L 0 110 Z"
            fill="var(--sand)"
          />
        </svg>
      </section>

      {/* ---------- What you can do ---------- */}
      <section className={styles.features}>
        <h2 className={styles.sectionTitle}>What you can do here</h2>
        <div className={styles.featureGrid}>
          {features.map((f) => (
            <FeatureCard key={f.to} {...f} />
          ))}
        </div>
        <p className={styles.next}>
          Coming next: live red tide data, saved favorite beaches and East Coast beaches.{' '}
          <Link to="/about#roadmap">See the plan</Link>
        </p>
      </section>
    </div>
  )
}
