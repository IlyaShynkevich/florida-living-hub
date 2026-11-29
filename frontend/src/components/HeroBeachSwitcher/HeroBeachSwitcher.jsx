import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../StatusBadge/StatusBadge'
import useBeaches from '../../hooks/useBeaches'
import BeachImage from '../BeachImage/BeachImage'
import SavedDataNote from '../SavedDataNote/SavedDataNote'
import { SkeletonBlock } from '../Skeleton/Skeleton'
import styles from './HeroBeachSwitcher.module.css'

// When live weather isn't available the numbers come from a fallback – say which.
const SOURCE_NOTE = {
  'backup-weather': () => 'Live · National Weather Service',
  'last-known': (b) =>
    `Last reading, ${b.weatherAgeMinutes >= 90 ? `${Math.round(b.weatherAgeMinutes / 60)} h` : `${b.weatherAgeMinutes} min`} ago`,
  typical: (b) => `Typical for ${b.typicalMonth} – live weather paused`,
}

// Hero copy lives here so it can be changed in one place.
export const HERO_HEADLINE = 'Is your beach good today?'
export const HERO_LEAD =
  'Every beach gets a green, yellow or red flag from live weather, wind and UV, plus rip current and red tide.'

// The home page shows only these four beaches. `apiName` must match the
// beach's `name` in GET /api/beaches exactly. A name that is not in the
// response is reported as an error, never skipped.
const HERO_BEACHES = [
  { label: 'Siesta Key', apiName: 'Siesta Key Beach' },
  { label: 'Clearwater Beach', apiName: 'Clearwater Beach' },
  { label: 'Anna Maria', apiName: 'Anna Maria Island Beach' },
  { label: 'St. Pete Beach', apiName: 'St. Pete Beach' },
]

// Same pennant colors as StatusBadge.module.css (.good/.caution/.danger --flag).
const FLAG_COLORS = { Go: '#2e9e46', Caution: '#f2a007', Avoid: '#d83a3a' }

// Formats one live weather value. null/undefined means the backend could not
// get it, so the tile says so in words instead of showing 0 or a dash.
function formatStat(value, unit) {
  if (value === null || value === undefined) return null
  return `${value}${unit}`
}

export default function HeroBeachSwitcher() {
  const [selected, setSelected] = useState(HERO_BEACHES[0].apiName)
  const { beaches, source, savedAt, refreshing, error, loading, retry } = useBeaches()
  const [failedImages, setFailedImages] = useState({})
  const chipRefs = useRef([])

  // A hero beach missing from the data is a bug: say so in the console.
  useEffect(() => {
    if (!beaches) return
    for (const b of HERO_BEACHES) {
      if (!beaches.some((d) => d.name === b.apiName)) {
        console.error(`[HeroBeachSwitcher] "${b.apiName}" is not in the GET /api/beaches response`)
      }
    }
  }, [beaches])

  // The technical detail goes to the console only; the card shows a plain
  // message and a retry button.
  useEffect(() => {
    if (error) console.error('[HeroBeachSwitcher] Could not load beaches:', error)
  }, [error])

  const handleImageError = (beach) => {
    console.error(`[HeroBeachSwitcher] Photo failed to load for "${beach.name}": ${beach.imageUrl}`)
    setFailedImages((prev) => ({ ...prev, [beach.id]: true }))
  }

  // Arrow keys move focus between chips. Tab still visits each chip.
  const handleChipKeyDown = (e, index) => {
    const last = HERO_BEACHES.length - 1
    let next = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = index === last ? 0 : index + 1
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = index === 0 ? last : index - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === null) return
    e.preventDefault()
    chipRefs.current[next].focus()
  }

  // Flag color for a chip's beach, or null while data is loading, failed, or
  // the beach has no flag. The dot is only drawn when a real flag exists.
  const flagColorFor = (apiName) => {
    if (!beaches) return null
    const match = beaches.find((b) => b.name === apiName)
    if (!match || !match.status) return null
    const color = FLAG_COLORS[match.status]
    if (!color) {
      console.error(`[HeroBeachSwitcher] Unknown flag status "${match.status}" for "${apiName}"`)
      return null
    }
    return color
  }

  const selectedChip = HERO_BEACHES.find((b) => b.apiName === selected)
  const beach = beaches ? beaches.find((b) => b.name === selected) : null

  let card
  if (loading) {
    // Same shape as the loaded card, so nothing jumps when data arrives.
    card = (
      <div className={styles.state} role="status">
        <SkeletonBlock dark className={styles.skeletonPhoto} />
        <SkeletonBlock dark className={styles.skeletonPill} />
        <div className={styles.skeletonStats} aria-hidden="true">
          <SkeletonBlock dark className={styles.skeletonStat} />
          <SkeletonBlock dark className={styles.skeletonStat} />
          <SkeletonBlock dark className={styles.skeletonStat} />
        </div>
        <p className={styles.stateText}>Waking up the live data&hellip;</p>
        <p className={styles.stateHint}>The server can take up to a minute to start.</p>
      </div>
    )
  } else if (!beaches) {
    card = (
      <div className={styles.state} role="alert">
        <p className={styles.stateText}>
          Live data is unavailable right now. Try again in a moment.
        </p>
        <button type="button" className={styles.retry} onClick={retry}>
          Try again
        </button>
      </div>
    )
  } else if (!beach) {
    card = (
      <div className={styles.state} role="alert">
        <p className={styles.stateText}>{selectedChip.label} is missing from the live data</p>
        <p className={styles.stateHint}>
          The server did not return a beach named &ldquo;{selected}&rdquo;.
        </p>
      </div>
    )
  } else {
    // The NWS source has no water temperature or UV, so show what it does have.
    const stats =
      beach.dataStatus === 'backup-weather'
        ? [
            { label: 'Air temp', value: formatStat(beach.airTemperature, '°F') },
            { label: 'Wind', value: formatStat(beach.windSpeed, ' mph') },
            {
              label: 'Rain chance',
              value: formatStat(beach.today?.rainOutlook?.maxChanceRestOfDay, '%'),
            },
          ]
        : [
            { label: 'Water temp', value: formatStat(beach.waterTemperature, '°F') },
            { label: 'Wind', value: formatStat(beach.windSpeed, ' mph') },
            { label: 'UV', value: formatStat(beach.uvIndex, '') },
          ]
    card = (
      // key restarts the fade each time the beach changes.
      <div key={beach.id} className={styles.beachView}>
        {failedImages[beach.id] ? (
          <div className={styles.photoFallback}>
            <span className={styles.photoFallbackName}>{beach.name}</span>
            <span className={styles.photoFallbackNote}>Photo unavailable</span>
          </div>
        ) : (
          <BeachImage
            className={styles.photo}
            src={beach.imageUrl}
            sizes="(max-width: 900px) 100vw, 560px"
            alt={`${beach.name}, ${beach.cityOrArea}`}
            fetchPriority="high"
            onError={() => handleImageError(beach)}
          />
        )}

        <div className={styles.overlay} aria-live="polite" aria-atomic="true">
          <div className={styles.pill}>
            {beach.status ? (
              <StatusBadge status={beach.status} />
            ) : (
              <span className={styles.noFlag}>No flag yet</span>
            )}
            <span className={styles.pillName}>{beach.name}</span>
          </div>

          <div className={styles.bottom}>
            <SavedDataNote
              dark
              source={source}
              savedAt={savedAt}
              refreshing={refreshing}
              error={error}
              onRetry={retry}
            />
            {SOURCE_NOTE[beach.dataStatus] && (
              <p className={styles.sourceNote}>{SOURCE_NOTE[beach.dataStatus](beach)}</p>
            )}
            <ul className={styles.stats}>
              {stats.map((s) => (
                <li key={s.label} className={styles.stat}>
                  <span className={styles.statLabel}>{s.label}</span>
                  {s.value === null ? (
                    <span className={styles.statMissing}>Not available</span>
                  ) : (
                    <span className={`${styles.statValue} tnum`}>{s.value}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={styles.content}>
        <h1 className={styles.title}>{HERO_HEADLINE}</h1>
        <p className={styles.lead}>{HERO_LEAD}</p>

        <div className={styles.picker}>
          <span className={styles.pickerLabel} id="hero-beach-label">
            Choose a beach
          </span>
          <div className={styles.chips} role="group" aria-labelledby="hero-beach-label">
            {HERO_BEACHES.map((b, i) => (
              <button
                key={b.apiName}
                ref={(el) => {
                  chipRefs.current[i] = el
                }}
                type="button"
                className={styles.chip}
                aria-pressed={selected === b.apiName}
                onClick={() => setSelected(b.apiName)}
                onKeyDown={(e) => handleChipKeyDown(e, i)}
              >
                {selected === b.apiName && flagColorFor(b.apiName) && (
                  <span
                    className={styles.chipDot}
                    style={{ background: flagColorFor(b.apiName) }}
                    aria-hidden="true"
                  />
                )}
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <Link to="/beach-finder" className={styles.cta}>
          See all 17 beaches
        </Link>
      </div>

      <div className={styles.card}>{card}</div>
    </>
  )
}
