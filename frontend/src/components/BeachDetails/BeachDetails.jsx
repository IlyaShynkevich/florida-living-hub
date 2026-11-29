import { Link, useNavigate } from 'react-router-dom'
import StatusBadge from '../StatusBadge/StatusBadge'
import BestTimeToGo from '../BestTimeToGo/BestTimeToGo'
import NearbySection from '../NearbySection/NearbySection'
import TodayAtBeach from '../TodayAtBeach/TodayAtBeach'
import BeachDayTimeline from '../BeachDayTimeline/BeachDayTimeline'
import BeachAlerts from '../BeachAlerts/BeachAlerts'
import OfficialSources from '../OfficialSources/OfficialSources'
import BeachAmenities from '../BeachAmenities/BeachAmenities'
import { formatBeachTime } from '../../utils/formatTime'
import styles from './BeachDetails.module.css'

export default function BeachDetails({ beach, notice = null }) {
  const navigate = useNavigate()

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
        </div>
        <div className={styles.heroRight}>
          <StatusBadge status={beach.status} />
        </div>
      </div>

      <BeachAlerts alerts={beach.alerts} status={beach.alertsStatus} />

      {notice}

      {/* Laptop and up: the day's answer and conditions on the left, planning
          extras in a narrower column on the right. Phones keep this exact
          reading order in a single column. */}
      <div className={styles.layout}>
        <div className={styles.column}>
          <section className={`${styles.section} ${styles.recSection}`}>
            <div className={styles.recHeader}>
              <h2 className={styles.sectionTitle}>Should you go today?</h2>
              <span className={styles.demoTag}>Live weather and NWS alerts</span>
            </div>

            <div className={styles.recTop}>
              <div className={styles.recScoreBlock}>
                {/* rec.score is null when live weather was unavailable – show "–",
                never an incomplete number that reads as a real score. */}
                <span className={`${styles.recScoreNum} ${styles[`score${rec.label}`]}`}>
                  {rec.score ?? '–'}
                </span>
                {rec.score != null && <span className={styles.recScoreOf}>/100</span>}
              </div>
              <div className={styles.recMain}>
                <span className={`${styles.recLabelBadge} ${styles[`badge${rec.label}`]}`}>
                  {rec.label}
                </span>
                <p className={styles.recExplanation}>{rec.explanation}</p>
              </div>
            </div>

            {rec.warnings.length > 0 && (
              <ul className={styles.recWarnings}>
                {rec.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}

            {rec.positives.length > 0 && (
              <ul className={styles.recPositives}>
                {rec.positives.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            )}

            <p className={styles.recFooter}>
              Scored from live Open-Meteo weather and waves, live NWS alerts and a{' '}
              <strong>demo</strong> red tide value.
            </p>
          </section>

          <BeachDayTimeline timeline={beach.today?.timeline} />

          <BestTimeToGo
            uvIndex={beach.uvIndex}
            heatRisk={beach.heatRisk}
            weatherCondition={beach.weatherCondition}
            rainOutlook={beach.today?.rainOutlook}
            sunset={beach.today?.sunset}
            ripCurrentRisk={beach.ripCurrentRisk}
          />

          <TodayAtBeach today={beach.today} />

          <div className={styles.grid}>
            <section className={styles.section}>
              <div className={styles.recHeader}>
                <h2 className={styles.sectionTitle}>Weather</h2>
                <span className={styles.demoTag}>
                  {{
                    'backup-weather': 'Live from the National Weather Service',
                    'last-known': 'Last known reading',
                    typical: `Typical for ${beach.typicalMonth}`,
                  }[beach.dataStatus] ?? 'Live from Open-Meteo'}
                </span>
              </div>
              <ul className={styles.detailList}>
                <li>
                  <span>Condition</span>
                  <strong>{beach.weatherCondition ?? '–'}</strong>
                </li>
                <li>
                  <span>Air temperature</span>
                  <strong>{beach.airTemperature ?? '–'}°F</strong>
                </li>
                <li>
                  <span>Water temperature</span>
                  <strong>{beach.waterTemperature ?? '–'}°F</strong>
                </li>
                <li>
                  <span>Wind</span>
                  <strong>{beach.windSpeed ?? '–'} mph</strong>
                </li>
                <li>
                  <span>UV index</span>
                  <strong>{beach.uvIndex ?? '–'}</strong>
                </li>
              </ul>
              {beach.liveDataError && (
                <div className={styles.cautionBox} role="alert">
                  {beach.liveDataError}
                  {['degraded', 'unavailable', 'backup-weather'].includes(beach.dataStatus) &&
                    ' Missing values are shown as “–” rather than estimated.'}
                </div>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.recHeader}>
                <h2 className={styles.sectionTitle}>In the water</h2>
                <span className={styles.demoTag}>Rip current live from NWS</span>
              </div>
              <ul className={styles.detailList}>
                <li>
                  <span>Rip current</span>
                  <strong className={styles[ripClass]}>{rip.label ?? '–'}</strong>
                </li>
                <li>
                  <span>
                    Red tide <span className={styles.inlineDemo}>(demo)</span>
                  </span>
                  <strong className={styles[`tide${beach.redTideStatus}`]}>
                    {beach.redTideStatus ?? '–'}
                  </strong>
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
                Red tide is demo data – see FWC under “Check before you go”.
              </p>
              {beach.cautionNotes && <div className={styles.cautionBox}>{beach.cautionNotes}</div>}
            </section>
          </div>

          <BeachAmenities amenities={beach.amenities} />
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

          <NearbySection
            foodIdeas={beach.nearbyFoodIdeas}
            activityIdeas={beach.nearbyActivityIdeas}
          />

          {beach.tips && beach.tips.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Local tips</h2>
              <ul className={styles.tipsList}>
                {beach.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </section>
          )}

          <OfficialSources sources={beach.officialSources} />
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
          <strong>Red tide status is demo / illustrative data</strong> – it is not connected to any
          live feed and does not reflect current real-world conditions.
        </p>
        {beach.liveDataError && (
          <p className={styles.disclaimerText} role="alert">
            <strong>Live weather is not current for this beach.</strong> {beach.liveDataError}
          </p>
        )}
        <ul className={styles.disclaimerList}>
          <li>Always check official local sources before swimming or visiting.</li>
          <li>Observe posted beach safety flags and follow lifeguard instructions.</li>
          <li>Red tide data shown here is demo data and is not accurate for today. Check FWC.</li>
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
