import { apiUrl } from '../config/api'

// One place that loads GET /api/beaches for the whole site, so pages never
// wait on the backend twice and can show something useful straight away.
//
// Where beach data can come from, fastest first:
//   1. memory: already loaded on this visit (instant when moving between pages)
//   2. saved: the last good response, saved in this browser (instant on return visits)
//   3. snapshot: a copy of the live API saved every 30 minutes by a GitHub
//      Action (.github/workflows/weather-snapshot.yml). It is served from a fast
//      static host, so a first visit has data while the free backend wakes up.
//   4. live: the backend itself. It always replaces 1-3 when it answers.
//
// Saved data and the snapshot are always labeled with their age in the UI.

const SAVED_KEY = 'flh-beaches-v1'
// Saved data older than this is not shown: conditions change during the day.
export const MAX_SAVED_AGE_MS = 6 * 60 * 60 * 1000
// Live data younger than this is reused instead of asking the backend again.
const FRESH_MS = 5 * 60 * 1000
// The snapshot is only fetched when the backend is slow to answer.
export const SNAPSHOT_DELAY_MS = 800

const DEFAULT_SNAPSHOT_URL =
  'https://raw.githubusercontent.com/IlyaShynkevich/florida-living-hub/weather-data/beaches-api.json'

export const SNAPSHOT_URL =
  import.meta.env.VITE_SNAPSHOT_URL ?? (import.meta.env.PROD ? DEFAULT_SNAPSHOT_URL : '')

let livePromise = null
let liveResult = null

function isUsable(entry) {
  return (
    entry &&
    Array.isArray(entry.data) &&
    typeof entry.savedAt === 'number' &&
    Date.now() - entry.savedAt < MAX_SAVED_AGE_MS
  )
}

function save(entry) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(entry))
  } catch {
    // Private mode or full storage: the site still works, just without the saved copy.
  }
}

/** The last good response saved in this browser, or null. */
export function readSaved() {
  try {
    const entry = JSON.parse(localStorage.getItem(SAVED_KEY))
    return isUsable(entry) ? entry : null
  } catch {
    return null
  }
}

/** Live data already loaded on this visit, or null. */
export function getLiveResult() {
  return liveResult
}

function isFresh(entry) {
  return entry && Date.now() - entry.savedAt < FRESH_MS
}

/**
 * Loads live beaches from the backend. Calls made while a request is running
 * share it. Resolves to { data, meta, savedAt }.
 */
export function fetchLiveBeaches({ force = false } = {}) {
  if (!force && livePromise) return livePromise
  if (!force && isFresh(liveResult)) return Promise.resolve(liveResult)

  const url = apiUrl('/api/beaches')
  const request = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`Request failed: ${res.status}`)
      return res.json()
    })
    .then((json) => {
      if (!Array.isArray(json.data)) throw new Error(`GET ${url} returned no data array`)
      const entry = { data: json.data, meta: json.meta ?? null, savedAt: Date.now() }
      liveResult = entry
      save(entry)
      return entry
    })
  livePromise = request
  // Once it settles, the next caller starts a new request (or reuses fresh data).
  request.then(
    () => {
      if (livePromise === request) livePromise = null
    },
    () => {
      if (livePromise === request) livePromise = null
    }
  )
  return request
}

/** The GitHub snapshot, or null when it is off, missing, broken or too old. */
export function fetchSnapshot() {
  if (!SNAPSHOT_URL) return Promise.resolve(null)
  return fetch(SNAPSHOT_URL)
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => {
      if (!json || !json.response) return null
      const entry = {
        data: json.response.data,
        meta: json.response.meta ?? null,
        savedAt: Date.parse(json.savedAt),
      }
      return isUsable(entry) ? entry : null
    })
    .catch(() => null)
}

/** Finds one beach in live or saved data, for an instant detail page. */
export function findKnownBeach(id) {
  const entry = liveResult || readSaved()
  if (!entry) return null
  const beach = entry.data.find((b) => b.id === id)
  return beach ? { beach, meta: entry.meta, savedAt: entry.savedAt } : null
}

/** Test helper: forget everything loaded so far. */
export function resetBeachStore() {
  livePromise = null
  liveResult = null
}
