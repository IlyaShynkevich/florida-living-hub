import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AtAGlance from '../AtAGlance/AtAGlance'
import FavoriteButton from '../FavoriteButton/FavoriteButton'
import ShareButton from '../ShareButton/ShareButton'
import NearbySection from '../NearbySection/NearbySection'
import TodayAtBeach from '../TodayAtBeach/TodayAtBeach'
import BeachDayTimeline from '../BeachDayTimeline/BeachDayTimeline'
import BeachAlerts from '../BeachAlerts/BeachAlerts'
import OfficialSources from '../OfficialSources/OfficialSources'
import BeachAmenities from '../BeachAmenities/BeachAmenities'
import { formatBeachTime } from '../../utils/formatTime'
import { redTideView } from '../../utils/redTide'
import styles from './BeachDetails.module.css'

export default function BeachDetails({ beach, notice = null }) {
  const navigate = useNavigate()

  // The tab title (and bookmarks) name the beach.
  useEffect(() => {
    const previous = document.title
    document.title = `${beach.name} – Florida Living Hub`
    return () => {
      document.title = previous
    }
  }, [beach.name])

  const parkingDifficulty = beach.parkingDifficulty

  const arrivalTip =
    parkingDifficulty === 'Difficult'
      ? 'Parking fills early, especially on weekends and holidays. Arriving before mid-morning is strongly recommended. Consider rideshare or local transit if available.'
      : parkingDifficulty === 'Moderate'
        ? 'Parking can fill on busy weekends and holidays. Arriving before mid-morning is a good idea.'
        : 'Parking is generally easier here than at busier beaches, though arriving earlier always gives more options.'

  const difficultyStyle =
    parkingDifficulty === 'Difficult'
      ? 'riskHigh'
      : parkingDifficulty === 'Moderate'
        ? 'riskModerate'
        : 'riskLow'

  const rec = beach.recommendation
  const tide = redTideView(beach.redTide)
  const rip = beach.ripCurrent || {}
  const ripClass = rip.risk === 'High' ? 'riskHigh' : rip.risk === 'Moderate' ? 'riskModerate' : ''

  return (
    <div className={styles.wrapper}>
      <div className={styles.topBar}>
        <button className={styles.back} onClick={() => navigate(-1)}>
          ← Back
        </button>
        <Link
          className={styles.compareLink}
          to={`/compare?beaches=${encodeURIComponent(beach.id)}`}
        >
          Compare with other beaches
        </Link>
      </div>

      <div className={styles.hero}>
        <div>
          <h1 className={styles.name}>{beach.name}</h1>
          <p className={styles.place}>
            {beach.cityOrArea}, {beach.region}
          </p>
          <p className={styles.description}>{beach.shortDescription}</p>
          <div className={styles.heroActions}>
            <FavoriteButton beachId={beach.id} beachName={beach.name} />
            <ShareButton
              title={`${beach.name} – Florida Living Hub`}
              text={`${beach.name}: today's flag is ${beach.status ?? 'not set yet'}.`}
              url={`${window.location.origin}/beaches/${beach.id}`}
            />
          </div>
        </div>
      </div>

      <BeachAlerts alerts={beach.alerts} status={beach.alertsStatus} />

      <AtAGlance beach={beach} />

      {notice}

      {/* Laptop and up: the day's answer and conditions on the left, planning
          extras in a narrower column on the right. Phones keep this exact
          reading order in a single column. */}
      <div className={styles.layout}>
        <div className={styles.column}>
          <section className={`${styles.section} ${styles.recSection}`}>
            <div className={styles.recHeader}>
              <h2 className={styles.sectionTitle}>Why this score</h2>
            </div>

            {rec.warnings.length > 0 && (
              <ul className={styles.recWarnings}>
                {rec.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}

            {/* The good news is one tap away: warnings are what change a plan. */}
            {rec.positives.length > 0 && (
              <details className={styles.recMore} open={rec.warnings.length === 0}>
                <summary>What&rsquo;s going well ({rec.positives.length})</summary>
                <ul className={styles.recPositives}>
                  {rec.positives.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </details>
            )}

            <p className={styles.recFooter}>
              Scored from live Open-Meteo weather and waves, live NWS alerts and FWC red tide
              samples.
            </p>
          </section>

          <BeachDayTimeline timeline={beach.today?.timeline} />

          <TodayAtBeach today={beach.today} />

          <section className={styles.section}>
            <div className={styles.recHeader}>
              <h2 className={styles.sectionTitle}>In the water</h2>
              <span className={styles.demoTag}>NWS and FWC</span>
            </div>
            <ul className={styles.detailList}>
              <li>
                <span>Rip current</span>
                <strong className={styles[ripClass]}>{rip.label ?? '–'}</strong>
              </li>
              <li>
                <span>Red tide</span>
                <strong className={styles[`tideTone_${tide.tone}`]}>{tide.short}</strong>
              </li>
            </ul>
            <p className={styles.sourceNote}>
              {rip.status === 'alert' && (
                <>
                  NWS {rip.alertEvent} in effect
                  {rip.until ? ` until ${formatBeachTime(rip.until)}` : ''}.{' '}
                </>
              )}
              {rip.status === 'no-alert' && (
                <>
                  No NWS rip current statement is active. That is not a guarantee of calm water –
                  always check the flags.{' '}
                </>
              )}
              {rip.status === 'unavailable' && (
                <>NWS alerts could not be reached. Check the beach flags before swimming. </>
              )}
              Red tide: {tide.detail}
            </p>
            {beach.cautionNotes && <div className={styles.cautionBox}>{beach.cautionNotes}</div>}
          </section>
        </div>

        <div className={`${styles.column} ${styles.aside}`}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Parking and getting there</h2>
            <ul className={styles.detailList}>
              <li>
                <span>Parking difficulty</span>
                <strong className={styles[difficultyStyle]}>{parkingDifficulty}</strong>
              </li>
            </ul>
            <ul className={styles.noteList} style={{ marginTop: '0.5rem' }}>
              <li className={styles.noteItem}>
                <div className={styles.noteLabel}>Parking notes</div>
                <div className={styles.noteValue}>{beach.parkingNotes ?? '–'}</div>
              </li>
              <li className={styles.noteItem}>
                <div className={styles.noteLabel}>Arrival tip</div>
                <div className={styles.noteValue}>{arrivalTip}</div>
              </li>
              {beach.accessNotes && (
                <li className={styles.noteItem}>
                  <div className={styles.noteLabel}>Getting there</div>
                  <div className={styles.noteValue}>{beach.accessNotes}</div>
                </li>
              )}
            </ul>
          </section>

          <OfficialSources sources={beach.officialSources} />
        </div>
      </div>

      {/* Amenities (long, different per beach) runs full width, then Nearby
          shares a row with "Good for" and local tips. That keeps the two
          columns above close in height, so neither ends with an empty gap. */}
      <div className={styles.extras}>
        <BeachAmenities amenities={beach.amenities} />
      </div>
      <div className={styles.pair}>
        <NearbySection
          foodIdeas={beach.nearbyFoodIdeas}
          activityIdeas={beach.nearbyActivityIdeas}
        />
        <div className={styles.stack}>
          {beach.bestFor && beach.bestFor.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Good for</h2>
              <div className={styles.tagList}>
                {beach.bestFor.map((tag) => (
                  <span key={tag} className={styles.tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}

          {beach.tips && beach.tips.length > 0 && (
            <section className={`${styles.section} ${styles.tipsSection}`}>
              <h2 className={styles.sectionTitle}>Local tips</h2>
              <ul className={styles.tipsList}>
                {beach.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <section className={`${styles.section} ${styles.disclaimerSection}`}>
        <h2 className={styles.sectionTitle}>About this data</h2>
        <p className={styles.disclaimerText}>
          Condition data on this page comes from two different places.{' '}
          <strong>
            Air and water temperature, wind, UV, waves, tides, sunrise/sunset and rain chance are
            live
          </strong>
          , from the Open-Meteo forecast and marine APIs
          {beach.conditionsObservedAt
            ? ` (observation time ${beach.conditionsObservedAt.replace('T', ' ')} local)`
            : ''}
          .{' '}
          <strong>
            Rip current and weather alerts are live from the National Weather Service.
          </strong>{' '}
          <strong>Red tide comes from FWC water samples</strong> taken within about 5 miles in the
          last two weeks. Samples are not taken every day, so conditions can change between them.
        </p>
        {beach.liveDataError && (
          <p className={styles.disclaimerText} role="alert">
            <strong>Live weather is not current for this beach.</strong> {beach.liveDataError}
          </p>
        )}
        <ul className={styles.disclaimerList}>
          <li>Always check official local sources before swimming or visiting.</li>
          <li>Observe posted beach safety flags and follow lifeguard instructions.</li>
          <li>
            Red tide shows the latest FWC sample nearby, with its date. If you smell it or cough at
            the beach, leave the water area and check FWC.
          </li>
          <li>
            “No NWS warning” means no statement was issued – not that rip currents are absent.
          </li>
          <li>Live weather is a forecast model output, not an on-site measurement.</li>
          <li>This page does not guarantee beach safety. Use your own judgment.</li>
        </ul>
      </section>
    </div>
  )
}
