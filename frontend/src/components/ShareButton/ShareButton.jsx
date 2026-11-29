import { useEffect, useRef, useState } from 'react'
import styles from './ShareButton.module.css'

/**
 * Shares a link. Phones open their own share sheet (Web Share API); other
 * browsers copy the link and say so. If copying is blocked too, the link is
 * shown, selected, ready to copy by hand.
 */
export default function ShareButton({ title, text, url }) {
  const [state, setState] = useState('idle') // idle | copied | manual
  const inputRef = useRef(null)
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '')

  useEffect(() => {
    if (state !== 'copied') return undefined
    const t = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(t)
  }, [state])

  useEffect(() => {
    if (state === 'manual') inputRef.current?.select()
  }, [state])

  async function onShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl })
        return
      } catch (err) {
        if (err && err.name === 'AbortError') return // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  return (
    <span className={styles.wrap}>
      <button type="button" className={styles.button} onClick={onShare}>
        <svg viewBox="0 0 24 24" className={styles.icon} aria-hidden="true" focusable="false">
          <path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" />
          <path d="M6 11.5H5v9h14v-9h-1" />
        </svg>
        {state === 'copied' ? 'Link copied' : 'Share'}
      </button>
      <span className="sr-only" role="status">
        {state === 'copied' ? 'Link copied' : ''}
      </span>
      {state === 'manual' && (
        <input
          ref={inputRef}
          className={styles.manual}
          readOnly
          value={shareUrl}
          aria-label="Link to copy"
          onFocus={(e) => e.target.select()}
        />
      )}
    </span>
  )
}
