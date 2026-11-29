import { Link } from 'react-router-dom'
import LegalBody from '../components/LegalBody/LegalBody'
import styles from './LegalPage.module.css'

const UPDATED = 'November 29, 2026'
const ISSUES_URL = 'https://github.com/IlyaShynkevich/florida-living-hub/issues'

export default function PrivacyPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Privacy Policy</h1>
        <p className={styles.lede}>
          The short version: we don&rsquo;t ask who you are, we don&rsquo;t use cookies (favorites
          stay on your device), and we don&rsquo;t track you or sell anything about you.
        </p>
        <p className={styles.updated}>Last updated: {UPDATED}</p>
      </div>

      <LegalBody>
        <section className={styles.section}>
          <h2>What we collect</h2>
          <p>
            Florida Living Hub has no accounts, sign-ups, newsletters or contact forms. We do not
            ask for your name, email, phone number or location.
          </p>
          <p>
            The utility calculator sends your choices (city, apartment size, number of people and
            whether you need internet) to our server so it can work out an estimate. We do not save
            those answers or connect them to you.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Cookies, analytics and tracking</h2>
          <p>
            We do not set cookies, we do not use analytics or advertising tools, and we do not use
            tracking pixels. Because of that, you won&rsquo;t see a cookie banner here. If this ever
            changes, we will update this page first and ask for your consent where required.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Saved on your device</h2>
          <p>
            Two things are saved in your browser&rsquo;s own storage (called local storage), never
            on our server: the beaches you mark as favorites, and the last beach conditions we
            showed you, so the site loads faster next time. This is not a cookie, it is not sent to
            us, and it is not used to track you. You can remove it any time by un-hearting a beach
            or clearing this site&rsquo;s data in your browser settings.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Technical logs from our hosting providers</h2>
          <p>
            Like almost every website, the companies that host us automatically record basic
            technical details when your browser connects, such as your IP address, browser type, the
            page requested and the time. They use these logs to run, secure and debug the service,
            and keep them for a limited time under their own policies.
          </p>
          <ul>
            <li>
              <strong>Vercel</strong> hosts the website you are viewing.
            </li>
            <li>
              <strong>Render</strong> hosts the server that provides beach data and calculator
              estimates.
            </li>
            <li>
              <strong>Google Fonts</strong> delivers the fonts on this site, so your browser
              downloads them from Google&rsquo;s servers, which see your IP address.
            </li>
          </ul>
          <p>
            We also limit how many requests one IP address can make in a short time, to protect the
            site from abuse. That counter is kept in memory only and resets within minutes.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Where our beach data comes from</h2>
          <p>
            Our servers (not your browser) fetch public data from these providers. We never send
            them anything about you.
          </p>
          <ul>
            <li>
              <strong>Open-Meteo</strong>: weather, UV, water temperature, waves and tides. A
              scheduled GitHub Actions job also fetches this data about every 30 minutes as a backup
              copy.
            </li>
            <li>
              <strong>National Weather Service (NWS)</strong>: rip current statements, weather
              alerts and backup forecasts.
            </li>
            <li>
              <strong>Florida Fish and Wildlife Conservation Commission (FWC)</strong>: red tide
              water sample results.
            </li>
            <li>
              <strong>NOAA</strong>: long-term typical conditions used when live data is temporarily
              unavailable.
            </li>
          </ul>
          <p>
            Links to official sources such as FWC or the Florida Department of Health take you to
            their websites, which have their own privacy policies.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Children</h2>
          <p>
            This site is for a general audience and is not directed at children under 13. We do not
            knowingly collect personal information from anyone, including children.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Changes and questions</h2>
          <p>
            If we change how this site handles information, we will update this page and the
            &ldquo;Last updated&rdquo; date above. Questions? Open an issue on our{' '}
            <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
              GitHub page
            </a>
            .
          </p>
          <p>
            See also our <Link to="/terms">Terms of Use</Link> and{' '}
            <Link to="/safety">Beach Safety Disclaimer</Link>.
          </p>
        </section>
      </LegalBody>
    </div>
  )
}
