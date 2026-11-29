import { Link } from 'react-router-dom'
import styles from './AboutPage.module.css'

// The plan in three steps. This is the only place the roadmap lives, so the
// home page and the navigation link here instead of repeating it.
const plan = [
  {
    id: 'now',
    title: 'Live now',
    items: [
      'Today’s flag, score and conditions for 17 Gulf Coast beaches',
      'Live weather, UV and water temperature from Open-Meteo',
      'Live rip current statements and weather alerts from the National Weather Service',
      'Waves, tide times, sunrise, sunset and rain chance',
      'Red tide from FWC water samples near each beach',
      'A beach map with today’s flag on every beach',
      'An hour-by-hour beach day timeline',
      'Favorite beaches saved on your device, and a Share button',
      'Side-by-side beach comparison',
      'Parking, amenities and best time to go for each beach',
      'Monthly utility cost estimates for Florida cities',
    ],
  },
  {
    id: 'next',
    title: 'Next',
    items: ['East Coast and South Florida beaches', 'Crowd and parking indicators'],
  },
  {
    id: 'later',
    title: 'Later',
    items: [
      'Restaurants and local guides by area, with no paid placement',
      'Hotels and vacation rentals',
      'Moving to Florida: neighborhoods and cost of living',
      'Hurricane preparation and evacuation zones',
      'Flood zones and insurance basics',
      'A checklist for new residents',
      'Local service providers by region',
    ],
  },
]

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
        <div className={styles.plan}>
          {plan.map((step) => (
            <section
              key={step.id}
              className={`${styles.step} ${step.id === 'later' ? styles.later : ''}`}
            >
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <ul>
                {step.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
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
