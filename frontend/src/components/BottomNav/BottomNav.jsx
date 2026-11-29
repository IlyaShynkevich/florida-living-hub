import { NavLink } from 'react-router-dom'
import styles from './BottomNav.module.css'

/*
 * Custom line icons, drawn to the same rules as the brand wave mark and the
 * status flag: stroke only, no fill, round caps and joins, ~2/24 stroke weight.
 * They stroke in `currentColor`, so the existing tab colours (--text-light,
 * --blue-dark when active) keep driving them with no extra styling.
 *
 * Each shape is drawn from the site's own vocabulary rather than a generic set:
 * Beaches reuses the brand's wave curve, and Compare is two columns side by
 * side, like the comparison table.
 */
function Icon({ children }) {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

// Sun over the brand wave curve – same Q/T control points as the navbar mark,
// scaled from its 32px grid to 24px. The sun sits off-centre: centred above the
// waves it reads as a swimmer's head at 20px.
const BeachIcon = () => (
  <Icon>
    <circle cx="16.75" cy="6" r="2.9" />
    <path d="M3 14.5 Q6 11.5 9 14.5 T15 14.5 T21 14.5" />
    <path d="M3 19 Q6 16 9 19 T15 19 T21 19" />
  </Icon>
)

const UtilityIcon = () => (
  <Icon>
    <path d="M13 2.75 L6.5 13 H11 L10.5 21.25 L17.5 11 H13 Z" />
  </Icon>
)

const AboutIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11.25 V16.75" />
    <path d="M12 7.6 h0.01" />
  </Icon>
)

// A folded paper map with a pin, the shape people already read as "map".
const MapIcon = () => (
  <Icon>
    <path d="M3.5 6.5 L9 4.5 L15 6.5 L20.5 4.5 V17.5 L15 19.5 L9 17.5 L3.5 19.5 Z" />
    <path d="M9 4.5 V17.5" />
    <path d="M15 6.5 V19.5" />
  </Icon>
)

// Two columns side by side, the shape of the comparison table.
const CompareIcon = () => (
  <Icon>
    <rect x="3.75" y="4.75" width="7" height="14.5" rx="1.5" />
    <rect x="13.25" y="4.75" width="7" height="14.5" rx="1.5" />
    <path d="M6 9 H8.5" />
    <path d="M15.5 9 H18" />
  </Icon>
)

// Five tabs at most (iOS and Material both cap a tab bar at five), one per
// feature. The logo in the top bar is the way home, as on desktop.
const tabs = [
  { to: '/beach-finder', end: false, Icon: BeachIcon, label: 'Beaches' },
  { to: '/map', end: false, Icon: MapIcon, label: 'Map' },
  { to: '/compare', end: false, Icon: CompareIcon, label: 'Compare' },
  { to: '/calculator', end: false, Icon: UtilityIcon, label: 'Utility' },
  { to: '/about', end: false, Icon: AboutIcon, label: 'About' },
]

export default function BottomNav() {
  return (
    <nav className={styles.bar} aria-label="Main navigation">
      {tabs.map(({ to, end, Icon: TabIcon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}
        >
          <TabIcon />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
