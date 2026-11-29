import { useState } from 'react'
import BeachImage from '../BeachImage/BeachImage'
import { Link } from 'react-router-dom'
import StatusBadge from '../StatusBadge/StatusBadge'
import BeachScore from '../BeachScore/BeachScore'
import FavoriteButton from '../FavoriteButton/FavoriteButton'
import { redTideView } from '../../utils/redTide'
import { CheckIcon, InfoIcon, ParkingIcon } from '../Icons/Icons'
import styles from './BeachFlipCard.module.css'

const riskColor = { Low: styles.riskLow, Moderate: styles.riskMod, High: styles.riskHigh }
const tideColor = {
  good: styles.tideNone,
  caution: styles.tideLow,
  danger: styles.tideHigh,
}

// Weather/UV/temps come from Open-Meteo; rip current from NWS alerts; red tide from FWC samples.
// A degraded or unavailable feed is called out on the card rather than hidden.
const DATA_BADGE = {
  'live-weather': { text: 'Live Weather', broken: false },
  degraded: { text: 'Weather Data Incomplete', broken: true },
  unavailable: { text: 'Weather Unavailable', broken: true },
  'backup-weather': { text: 'Live Weather · NWS', broken: false },
  'last-known': { text: 'Last Known Weather', broken: true },
  typical: { text: 'Typical for Month', broken: true },
}

// One card, two sides:
//   front = overview (photo, description, family-friendly, parking)
//   back  = today's conditions (stats grid + Beach Day Score)
// Tapping/clicking the card flips it; "View Details" links out to the full page.
export default function BeachFlipCard({ beach }) {
  const [flipped, setFlipped] = useState(false)
  const dataBadge = DATA_BADGE[beach.dataStatus] || null
  const tide = redTideView(beach.redTide)

  const toggle = () => setFlipped((f) => !f)
  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      toggle()
    }
  }
  // keep the details link from also triggering a flip
  const stop = (e) => e.stopPropagation()

  return (
    <div className={`${styles.card} ${styles[beach.status?.replace(' ', '')] || ''}`}>
      {/* Outside the flip button (no button inside a button); hidden on the back. */}
      {!flipped && (
        <FavoriteButton
          beachId={beach.id}
          beachName={beach.name}
          variant="overlay"
          className={styles.favorite}
        />
      )}
      <div
        className={`${styles.inner} ${flipped ? styles.flipped : ''}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={
          flipped
            ? `${beach.name}: showing today's conditions and Beach Day Score. Activate to flip back to the overview.`
            : `${beach.name}: showing the overview. Activate to flip to today's conditions and Beach Day Score.`
        }
        onClick={toggle}
        onKeyDown={onKeyDown}
      >
        {/* ---------- FRONT: overview ---------- */}
        <div className={`${styles.face} ${styles.front}`}>
          <div className={styles.media}>
            <BeachImage
              className={styles.image}
              src={beach.imageUrl}
              sizes="(max-width: 640px) 100vw, 400px"
              alt={`${beach.name} shoreline`}
              loading="lazy"
              fallbackSrc="/images/placeholder-beach.svg"
            />
            <div className={styles.mediaBadges}>
              <StatusBadge status={beach.status} />
              {dataBadge && (
                <span
                  className={`${styles.demoBadge} ${dataBadge.broken ? styles.brokenBadge : styles.liveBadge}`}
                  title={
                    beach.liveDataError ||
                    'Weather, UV and water temperature are live from Open-Meteo. Rip current comes from live NWS alerts. Red tide comes from FWC samples.'
                  }
                >
                  {dataBadge.text}
                </span>
              )}
            </div>
          </div>

          <div className={styles.body}>
            <div>
              <h3 className={styles.name}>{beach.name}</h3>
              <p className={styles.location}>
                {beach.cityOrArea} &middot; {beach.region}
              </p>
            </div>

            <p className={styles.description}>{beach.shortDescription}</p>

            <div className={styles.meta}>
              <span className={styles.metaItem}>
                {beach.familyFriendly ? (
                  <CheckIcon size={16} className={`${styles.metaIcon} ${styles.iconGood}`} />
                ) : (
                  <InfoIcon size={16} className={`${styles.metaIcon} ${styles.iconCaution}`} />
                )}
                {beach.familyFriendly ? 'Family-friendly' : 'Check suitability'}
              </span>
              <span className={styles.metaItem}>
                <ParkingIcon size={16} className={`${styles.metaIcon} ${styles.iconParking}`} />
                <span className={styles.parkingText}>
                  <span className={styles.metaLabel}>Parking:</span> {beach.parkingNotes}
                </span>
              </span>
            </div>

            <div className={styles.footer}>
              <Link
                className={styles.detailsLink}
                to={`/beaches/${beach.id}`}
                onClick={stop}
                onKeyDown={stop}
              >
                View details →
              </Link>
              <span className={styles.flipHint}>
                <span className={styles.flipIcon} aria-hidden="true">
                  ⟳
                </span>
                Tap for conditions
              </span>
            </div>
          </div>
        </div>

        {/* ---------- BACK: today's conditions ---------- */}
        <div className={`${styles.face} ${styles.back}`}>
          <div className={styles.backBody}>
            <div className={styles.backHead}>
              <div>
                <span className={styles.backKicker}>Today&rsquo;s conditions</span>
                <h3 className={styles.name}>{beach.name}</h3>
              </div>
              <StatusBadge status={beach.status} showLabel={false} />
            </div>

            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Air</span>
                <span className={`${styles.statValue} tnum`}>{beach.airTemperature ?? '–'}°F</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Water</span>
                <span className={`${styles.statValue} tnum`}>
                  {beach.waterTemperature ?? '–'}°F
                </span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Wind</span>
                <span className={`${styles.statValue} tnum`}>{beach.windSpeed ?? '–'} mph</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>UV</span>
                <span className={`${styles.statValue} tnum`}>{beach.uvIndex ?? '–'}</span>
              </div>
            </div>

            {beach.liveDataError && (
              <p className={styles.liveError} role="alert">
                {beach.liveDataError}
              </p>
            )}

            <div className={styles.risks}>
              <span className={`${styles.riskBadge} ${riskColor[beach.ripCurrentRisk] || ''}`}>
                Rip current: {beach.ripCurrent?.label ?? '–'}
              </span>
              <span className={`${styles.riskBadge} ${tideColor[tide.tone] || ''}`}>
                Red tide: {tide.short}
              </span>
            </div>
            {beach.alerts?.length > 0 && (
              <p className={styles.liveError} role="alert">
                {beach.alerts.map((a) => a.event).join(', ')}
              </p>
            )}
            <p className={styles.demoNote}>
              Rip current from NWS alerts. Red tide from FWC samples.
            </p>

            <BeachScore score={beach.beachScore} />

            <div className={styles.footer}>
              <Link
                className={styles.detailsLink}
                to={`/beaches/${beach.id}`}
                onClick={stop}
                onKeyDown={stop}
              >
                View details →
              </Link>
              <span className={styles.flipHint}>
                <span className={styles.flipIcon} aria-hidden="true">
                  ⟳
                </span>
                Tap for overview
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
