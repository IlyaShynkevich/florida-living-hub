import styles from './Roadmap.module.css'

// The plan in three steps, shown as a left-to-right timeline on wide screens
// and a top-to-bottom one on phones. Shared by the home page and About.
const PLAN = [
  {
    id: 'now',
    phase: 'Live now',
    state: 'Available',
    heading: 'Gulf Coast beach planner',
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
    phase: 'Next',
    state: 'In progress',
    heading: 'More beaches, more detail',
    items: ['East Coast and South Florida beaches', 'Crowd and parking indicators'],
  },
  {
    id: 'later',
    phase: 'Later',
    state: 'Planned',
    heading: 'A full Florida living resource',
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

export default function Roadmap({ headingLevel = 3 }) {
  const Heading = `h${headingLevel}`
  return (
    <ol className={styles.timeline}>
      {PLAN.map((step) => (
        <li key={step.id} className={`${styles.node} ${styles[step.id]}`}>
          <span className={styles.marker} aria-hidden="true" />
          <div className={styles.card}>
            <p className={styles.phaseRow}>
              <span className={styles.phase}>{step.phase}</span>
              <span className={styles.state}>{step.state}</span>
            </p>
            <Heading className={styles.heading}>{step.heading}</Heading>
            <ul className={styles.list}>
              {step.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  )
}
