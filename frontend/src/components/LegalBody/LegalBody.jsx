import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from '../../pages/LegalPage.module.css'

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[‘’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Body of a long text page (Privacy, Terms, Safety). On laptops it puts an
// "On this page" list of the section headings beside the text, so the page
// uses the width without stretching lines past a readable length. On phones
// the list is hidden and the sections read top to bottom as before.
export default function LegalBody({ children }) {
  const contentRef = useRef(null)
  const [headings, setHeadings] = useState([])

  useEffect(() => {
    const found = []
    contentRef.current?.querySelectorAll('section > h2').forEach((h2) => {
      const section = h2.parentElement
      if (!section.id) section.id = slugify(h2.textContent)
      found.push({ id: section.id, label: h2.textContent })
    })
    setHeadings(found)
  }, [])

  return (
    <div className={styles.body}>
      {headings.length > 1 && (
        <nav className={styles.toc} aria-label="On this page">
          <p className={styles.tocTitle}>On this page</p>
          <ul className={styles.tocList}>
            {headings.map((h) => (
              <li key={h.id}>
                <Link to={{ hash: `#${h.id}` }} className={styles.tocLink}>
                  {h.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div ref={contentRef} className={styles.content}>
        {children}
      </div>
    </div>
  )
}
