// Favorite beaches, saved only in this browser (localStorage). No account, no
// cookie, nothing sent to a server. Pages read them with useFavorites().

export const FAVORITES_KEY = 'flh-favorites-v1'

const listeners = new Set()
let cache = null

function load() {
  try {
    const value = JSON.parse(localStorage.getItem(FAVORITES_KEY))
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** The saved beach ids, newest first. Same array until something changes. */
export function getFavorites() {
  if (cache === null) cache = load()
  return cache
}

function save(next) {
  cache = next
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next))
  } catch {
    // Private mode or full storage: favorites still work until the tab closes.
  }
  listeners.forEach((fn) => fn())
}

export function isFavorite(id) {
  return getFavorites().includes(id)
}

/** Adds or removes a beach. Returns true when it is now a favorite. */
export function toggleFavorite(id) {
  const current = getFavorites()
  if (current.includes(id)) {
    save(current.filter((x) => x !== id))
    return false
  }
  save([id, ...current])
  return true
}

export function subscribeFavorites(fn) {
  listeners.add(fn)
  // Keep several open tabs in step.
  const onStorage = (e) => {
    if (e.key === FAVORITES_KEY || e.key === null) {
      cache = null
      fn()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener('storage', onStorage)
  }
}

/** Test helper. */
export function resetFavorites() {
  cache = null
}
