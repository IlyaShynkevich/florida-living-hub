import styles from './LegalPage.module.css'
import contact from './ContactPage.module.css'

// Placeholder contact page. Nothing here is live yet: no email, phone or
// working form. To launch it, fill in CONTACT below (any field left as null
// keeps showing "Coming soon") and wire the form to a real endpoint.
const CONTACT = {
  email: null,
  phone: null,
  hours: null,
  businessEmail: null,
}

const SOON = 'Coming soon'

function ContactRow({ label, value, href }) {
  return (
    <li className={contact.row}>
      <span className={contact.label}>{label}</span>
      {value ? (
        href ? (
          <a href={href}>{value}</a>
        ) : (
          <span>{value}</span>
        )
      ) : (
        <span className={contact.soon}>{SOON}</span>
      )}
    </li>
  )
}

export default function ContactPage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <span className="eyebrow">Contact</span>
        <h1 className={styles.title}>Contact us</h1>
        <p className={styles.lede}>We&rsquo;re setting up our contact details. Check back soon.</p>
      </div>

      {/* Laptop and up: contact details on the left, the form on the right */}
      <div className={contact.split}>
        <div className={styles.content}>
          <section className={styles.section} aria-labelledby="contact-general">
            <h2 id="contact-general">General questions</h2>
            <ul className={contact.list}>
              <ContactRow
                label="Email"
                value={CONTACT.email}
                href={CONTACT.email && `mailto:${CONTACT.email}`}
              />
              <ContactRow
                label="Phone"
                value={CONTACT.phone}
                href={CONTACT.phone && `tel:${CONTACT.phone}`}
              />
              <ContactRow label="Hours" value={CONTACT.hours} />
            </ul>
          </section>

          <section className={styles.section} aria-labelledby="contact-business">
            <h2 id="contact-business">Business and partnerships</h2>
            <ul className={contact.list}>
              <ContactRow
                label="Email"
                value={CONTACT.businessEmail}
                href={CONTACT.businessEmail && `mailto:${CONTACT.businessEmail}`}
              />
            </ul>
          </section>
        </div>

        <section className={styles.section} aria-labelledby="contact-form">
          <h2 id="contact-form">Send a message</h2>
          <p>The contact form isn&rsquo;t open yet.</p>
          <form className={contact.form} onSubmit={(e) => e.preventDefault()} aria-disabled="true">
            <fieldset disabled className={contact.fieldset}>
              <label className={contact.field}>
                <span>Name</span>
                <input type="text" name="name" />
              </label>
              <label className={contact.field}>
                <span>Email</span>
                <input type="email" name="email" />
              </label>
              <label className={contact.field}>
                <span>Message</span>
                <textarea name="message" rows={4} />
              </label>
              <button type="submit" className={contact.button}>
                Send ({SOON.toLowerCase()})
              </button>
            </fieldset>
          </form>
        </section>
      </div>
    </div>
  )
}
