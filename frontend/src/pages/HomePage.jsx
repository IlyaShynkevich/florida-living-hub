import FeatureCard from '../components/FeatureCard/FeatureCard'
import HeroBeachSwitcher from '../components/HeroBeachSwitcher/HeroBeachSwitcher'
import Roadmap from '../components/Roadmap/Roadmap'
import { BoltIcon, CompareIcon, MapPinIcon, SearchBeachIcon } from '../components/Icons/Icons'
import styles from './HomePage.module.css'

// Each card goes to a different page. Four choices, each named for what you
// get there, so the home page is a map of the site and not a feature list.
const features = [
  {
    title: 'Beach Finder',
    description:
      "All 17 Gulf Coast beaches with today's flag, weather, UV, rip current alerts and parking notes.",
    action: 'Open Beach Finder',
    to: '/beach-finder',
    icon: SearchBeachIcon,
    tone: 'aqua',
  },
  {
    title: 'Beach map',
    description: 'Every beach on one map with today’s flag, so you can see what is close to you.',
    action: 'Open the map',
    to: '/map',
    icon: MapPinIcon,
    tone: 'teal',
  },
  {
    title: 'Compare beaches',
    description:
      'Put two or three beaches side by side. Green and red show which one is better today, row by row.',
    action: 'Compare beaches',
    to: '/compare',
    icon: CompareIcon,
    tone: 'coral',
  },
  {
    title: 'Utility costs',
    description:
      'Estimate monthly electricity, water and internet bills for Florida cities. Demo estimates for now.',
    action: 'Estimate costs',
    to: '/calculator',
    icon: BoltIcon,
    tone: 'sun',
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
      </section>

      {/* ---------- The plan, full width ---------- */}
      <section className={styles.roadmap} aria-labelledby="home-plan-title">
        <div className={styles.roadmapInner}>
          <h2 id="home-plan-title" className={styles.sectionTitle}>
            Where this is headed
          </h2>
          <p className={styles.sectionIntro}>
            We start at the beach and grow into a guide to Florida living. Here is what works today
            and what comes next.
          </p>
          <Roadmap />
        </div>
      </section>
    </div>
  )
}
