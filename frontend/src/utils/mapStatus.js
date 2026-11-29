// Shared helpers for the beach map: which flag color a beach gets, and how
// many beaches fly each flag today.

export const STATUSES = ['Go', 'Caution', 'Avoid']

const KNOWN = new Set(STATUSES)

/** 'Go' | 'Caution' | 'Avoid' | 'Unknown' – never guesses a flag. */
export function flagFor(beach) {
  return beach && KNOWN.has(beach.status) ? beach.status : 'Unknown'
}

/** { Go, Caution, Avoid, Unknown } counts for a list of beaches. */
export function countFlags(beaches) {
  const counts = { Go: 0, Caution: 0, Avoid: 0, Unknown: 0 }
  for (const b of beaches || []) counts[flagFor(b)] += 1
  return counts
}

/** Beaches that have usable coordinates. */
export function withCoordinates(beaches) {
  return (beaches || []).filter((b) => Number.isFinite(b.latitude) && Number.isFinite(b.longitude))
}

const ORDER = { Go: 0, Caution: 1, Avoid: 2, Unknown: 3 }

/** Best flag first, then the higher score, then north to south. */
export function sortForList(beaches) {
  return [...(beaches || [])].sort(
    (a, b) =>
      ORDER[flagFor(a)] - ORDER[flagFor(b)] ||
      (b.beachScore ?? -1) - (a.beachScore ?? -1) ||
      b.latitude - a.latitude
  )
}
