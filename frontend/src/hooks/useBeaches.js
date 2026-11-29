import { useCallback, useEffect, useState } from 'react'
import {
  fetchLiveBeaches,
  fetchSnapshot,
  getLiveResult,
  readSaved,
  SNAPSHOT_DELAY_MS,
} from '../data/beachStore'

function initialState() {
  const live = getLiveResult()
  if (live) return { beaches: live.data, meta: live.meta, source: 'live', savedAt: live.savedAt }
  const saved = readSaved()
  if (saved)
    return { beaches: saved.data, meta: saved.meta, source: 'saved', savedAt: saved.savedAt }
  return { beaches: null, meta: null, source: null, savedAt: null }
}

/**
 * All beaches, shown as early as possible (see data/beachStore.js).
 *
 * - beaches: the list, or null while nothing is available yet
 * - source: 'live' (from the backend) or 'saved' (an older copy, see savedAt)
 * - refreshing: live data is still on its way
 * - error: the last live request failed (beaches may still hold saved data)
 * - loading: nothing to show yet
 */
export default function useBeaches() {
  const [state, setState] = useState(() => ({ ...initialState(), error: null, refreshing: true }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let gotLive = false
    setState((s) => ({ ...s, error: null, refreshing: true }))

    fetchLiveBeaches({ force: attempt > 0 })
      .then((entry) => {
        gotLive = true
        if (cancelled) return
        setState({
          beaches: entry.data,
          meta: entry.meta,
          source: 'live',
          savedAt: entry.savedAt,
          error: null,
          refreshing: false,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setState((s) => ({ ...s, error: err, refreshing: false }))
      })

    // Only when the backend is slow (usually a cold start) and nothing newer
    // is on screen, show the saved GitHub snapshot while waiting.
    const timer = setTimeout(() => {
      if (gotLive || cancelled) return
      fetchSnapshot().then((snap) => {
        if (!snap || cancelled || gotLive) return
        setState((s) =>
          s.source === 'live' || (s.savedAt && s.savedAt >= snap.savedAt)
            ? s
            : { ...s, beaches: snap.data, meta: snap.meta, source: 'saved', savedAt: snap.savedAt }
        )
      })
    }, SNAPSHOT_DELAY_MS)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { ...state, loading: !state.beaches && !state.error, retry }
}
