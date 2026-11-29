import { Link } from 'react-router-dom'
import LegalBody from '../components/LegalBody/LegalBody'
import styles from './LegalPage.module.css'

const UPDATED = 'November 29, 2026'
const ISSUES_URL = 'https://github.com/IlyaShynkevich/florida-living-hub/issues'

export default function TermsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <span className="eyebrow">Terms</span>
        <h1 className={styles.title}>Terms of Use</h1>
        <p className={styles.lede}>
          By using Florida Living Hub, you agree to these terms. They are written in plain language
          on purpose.
        </p>
        <p className={styles.updated}>Last updated: {UPDATED}</p>
      </div>

      <LegalBody>
        <section className={styles.section}>
          <h2>What this site is</h2>
          <p>
            Florida Living Hub is a free information tool. It helps you plan a beach day and
            estimate living costs in Florida. It is a beta and still changing.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Information only, not advice</h2>
          <ul>
            <li>
              Beach conditions, scores and &ldquo;best time to go&rdquo; tips are estimates based on
              third-party data. They can be late, incomplete or wrong.
            </li>
            <li>
              Some information is clearly labelled as demo data (for example red tide and utility
              rates) and is not real.
            </li>
            <li>Utility estimates are rough guides, not quotes or prices from any provider.</li>
            <li>Nothing here is safety, medical, legal, financial or real-estate advice.</li>
          </ul>
          <p>
            Read our <Link to="/safety">Beach Safety Disclaimer</Link> before relying on any beach
            information.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Your responsibility</h2>
          <p>
            You decide whether and where to go to the beach or swim. Always follow posted flags,
            lifeguards, official warnings and local authorities, even when this site shows something
            different.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Fair use of the site</h2>
          <p>
            Please don&rsquo;t try to break, overload or misuse the site or its server, scrape it
            heavily, or use it for anything illegal. We may limit or block access to protect the
            service.
          </p>
        </section>

        <section className={styles.section}>
          <h2>No warranty</h2>
          <p>
            The site is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without any
            promise that it will be accurate, complete, available or error-free. We may change,
            pause or stop any part of it at any time.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Limit of liability</h2>
          <p>
            To the fullest extent allowed by law, Florida Living Hub and the people who run it are
            not responsible for any loss, injury or damage that comes from using, or relying on,
            this site or its information.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Third-party data and links</h2>
          <p>
            Data comes from public providers such as Open-Meteo, the National Weather Service and
            NOAA. Links to other websites are for convenience; we don&rsquo;t control them and
            aren&rsquo;t responsible for their content.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Open source</h2>
          <p>
            The code behind this site is open source and available on GitHub under the terms of its
            repository. These Terms cover use of the website itself.
          </p>
        </section>

        <section className={styles.section}>
          <h2>Florida law, changes and contact</h2>
          <p>
            These terms are governed by the laws of the State of Florida, USA. We may update them;
            the &ldquo;Last updated&rdquo; date above shows the latest version, and using the site
            after a change means you accept it.
          </p>
          <p>
            Questions? Open an issue on our{' '}
            <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
              GitHub page
            </a>
            . See also our <Link to="/privacy">Privacy Policy</Link>.
          </p>
        </section>
      </LegalBody>
    </div>
  )
}
